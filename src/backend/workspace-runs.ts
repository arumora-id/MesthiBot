import { type ChildProcess, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createWriteStream, type WriteStream } from "node:fs";
import { mkdir, open, readdir, readFile, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import type { WorkspaceRun, WorkspaceScript } from "@mesthibot/contracts/ipc";
import { isDynamicRecord, isString } from "@mesthibot/contracts/runtime-values";
import { Effect, Schema } from "effect";
import { causeHelpers } from "./effect-boundary";
import { isMissingFileError } from "./file-errors";
import { listeningPorts, portsInText } from "./listening-ports";

export class WorkspaceRunsError extends Schema.TaggedError<WorkspaceRunsError>()("WorkspaceRunsError", {
  cause: Schema.Unknown,
}) {}

const { io } = causeHelpers(WorkspaceRunsError);

interface LiveRun {
  run: WorkspaceRun;
  child: ChildProcess;
  log: WriteStream;
  written: number;
  stopping: boolean;
  logPorts: Set<number>;
  logTail: string;
  portsCheckedAt: number;
}

const MAX_SCRIPTS = 60;
const MAX_LOG_BYTES = 2 * 1024 * 1024;
const MAX_RUNS_KEPT = 20;
const MAX_LOG_READ = 256 * 1024;
const SCRIPT_NAME = /^[A-Za-z0-9:._-]{1,80}$/u;
const PORT_CHECK_MS = 2_000;
const LOG_TAIL = 200;

export interface WorkspaceRunsOptions {
  stateRoot: string;
  onChange?: (run: WorkspaceRun) => void;
}

export class WorkspaceRuns {
  readonly #stateRoot: string;
  readonly #onChange: ((run: WorkspaceRun) => void) | undefined;
  readonly #live = new Map<string, LiveRun>();
  readonly #history = new Map<string, WorkspaceRun[]>();

  constructor(options: WorkspaceRunsOptions) {
    this.#stateRoot = options.stateRoot;
    this.#onChange = options.onChange;
  }

  readonly listScripts = Effect.fn("WorkspaceRuns.listScripts")(function* (this: WorkspaceRuns, workspacePath: string) {
    const scripts: WorkspaceScript[] = [];
    scripts.push(...(yield* packageScripts(workspacePath)));
    scripts.push(...(yield* makeTargets(workspacePath)));
    scripts.push(...(yield* composerScripts(workspacePath)));
    scripts.push(...(yield* dotnetScripts(workspacePath)));
    return scripts.slice(0, MAX_SCRIPTS);
  });

  readonly start = Effect.fn("WorkspaceRuns.start")(function* (
    this: WorkspaceRuns,
    agentId: string,
    workspacePath: string,
    scriptId: string,
  ) {
    const scripts = yield* this.listScripts(workspacePath);
    const script = scripts.find((candidate) => candidate.id === scriptId);
    if (!script) return yield* new WorkspaceRunsError({ cause: new Error("The script is not in this workspace.") });
    const runId = randomUUID();
    yield* io(() => mkdir(this.#stateRoot, { recursive: true, mode: 0o700 }));
    const log = createWriteStream(this.#logFile(runId), { mode: 0o600 });
    const child = spawn(script.command, {
      cwd: workspacePath,
      shell: true,
      detached: process.platform !== "win32",
      env: { ...process.env, FORCE_COLOR: "0", CI: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const run: WorkspaceRun = {
      runId,
      agentId,
      scriptId,
      command: script.command,
      status: "running",
      exitCode: null,
      startedAt: new Date().toISOString(),
      endedAt: null,
      ports: [],
    };
    const live: LiveRun = {
      run,
      child,
      log,
      written: 0,
      stopping: false,
      logPorts: new Set(),
      logTail: "",
      portsCheckedAt: 0,
    };
    this.#live.set(runId, live);
    this.#remember(run);
    const write = (chunk: Buffer) => {
      const text = live.logTail + chunk.toString("utf8");
      for (const port of portsInText(text)) live.logPorts.add(port);
      live.logTail = text.slice(-LOG_TAIL);
      if (live.written >= MAX_LOG_BYTES) return;
      const room = MAX_LOG_BYTES - live.written;
      const part = chunk.length > room ? chunk.subarray(0, room) : chunk;
      live.written += part.length;
      log.write(part);
    };
    child.stdout?.on("data", write);
    child.stderr?.on("data", write);
    const finish = (code: number | null) => {
      if (run.endedAt !== null) return;
      run.exitCode = code;
      run.status = live.stopping ? "stopped" : code === 0 ? "succeeded" : "failed";
      run.endedAt = new Date().toISOString();
      run.ports = [];
      this.#live.delete(runId);
      log.end();
      this.#onChange?.({ ...run });
    };
    child.on("error", () => finish(null));
    child.on("close", (code) => finish(code));
    this.#onChange?.({ ...run });
    return { ...run };
  });

  readonly stop = Effect.fn("WorkspaceRuns.stop")(function* (this: WorkspaceRuns, runId: string) {
    const live = this.#live.get(runId);
    if (!live) return false;
    live.stopping = true;
    yield* io(async () => {
      const pid = live.child.pid;
      if (pid === undefined) return;
      try {
        if (process.platform === "win32") live.child.kill();
        else process.kill(-pid, "SIGTERM");
      } catch {
        live.child.kill();
      }
    });
    return true;
  });

  readonly readLog = Effect.fn("WorkspaceRuns.readLog")(function* (this: WorkspaceRuns, runId: string) {
    const path = this.#logFile(runId);
    const size = yield* io(() =>
      stat(path).then(
        (info) => info.size,
        (error: unknown) => {
          if (isMissingFileError(error)) return 0;
          throw error;
        },
      ),
    );
    if (size === 0) return "";
    const start = Math.max(0, size - MAX_LOG_READ);
    return yield* io(async () => {
      const handle = await open(path, "r");
      try {
        const buffer = Buffer.alloc(size - start);
        await handle.read(buffer, 0, buffer.length, start);
        return buffer.toString("utf8");
      } finally {
        await handle.close();
      }
    });
  });

  readonly refreshPorts = Effect.fn("WorkspaceRuns.refreshPorts")(function* (this: WorkspaceRuns, agentId: string) {
    const now = Date.now();
    for (const live of this.#live.values()) {
      if (live.run.agentId !== agentId || now - live.portsCheckedAt < PORT_CHECK_MS) continue;
      live.portsCheckedAt = now;
      const groupId = process.platform === "win32" ? undefined : live.child.pid;
      live.run.ports = yield* io(() => listeningPorts(groupId, [...live.logPorts]));
    }
  });

  runs(agentId: string): WorkspaceRun[] {
    return (this.#history.get(agentId) ?? []).map((run) => ({ ...run, ports: [...run.ports] }));
  }

  ownsRun(agentId: string, runId: string): boolean {
    return (this.#history.get(agentId) ?? []).some((run) => run.runId === runId);
  }

  stopAll(): void {
    for (const runId of this.#live.keys()) Effect.runFork(this.stop(runId).pipe(Effect.ignore));
  }

  #remember(run: WorkspaceRun): void {
    const list = [run, ...(this.#history.get(run.agentId) ?? [])];
    const dropped = list.slice(MAX_RUNS_KEPT);
    this.#history.set(run.agentId, list.slice(0, MAX_RUNS_KEPT));
    for (const old of dropped) {
      if (!this.#live.has(old.runId)) void rm(this.#logFile(old.runId), { force: true });
    }
  }

  #logFile(runId: string): string {
    return join(this.#stateRoot, `${runId}.log`);
  }
}

function readText(path: string) {
  return io(() =>
    readFile(path, "utf8").catch((error: unknown) => {
      if (isMissingFileError(error)) return null;
      throw error;
    }),
  );
}

function fileExists(path: string) {
  return io(() =>
    stat(path).then(
      () => true,
      () => false,
    ),
  );
}

const packageScripts = Effect.fn("WorkspaceRuns.packageScripts")(function* (root: string) {
  const raw = yield* readText(join(root, "package.json"));
  if (raw === null) return [];
  const parsed = yield* Effect.try({ try: () => JSON.parse(raw), catch: () => null }).pipe(
    Effect.orElseSucceed(() => null),
  );
  if (!isDynamicRecord(parsed) || !isDynamicRecord(parsed.scripts)) return [];
  const runner =
    (yield* fileExists(join(root, "bun.lock"))) || (yield* fileExists(join(root, "bun.lockb")))
      ? "bun run"
      : (yield* fileExists(join(root, "pnpm-lock.yaml")))
        ? "pnpm run"
        : (yield* fileExists(join(root, "yarn.lock")))
          ? "yarn"
          : "npm run";
  return Object.entries(parsed.scripts)
    .filter(([name, value]) => SCRIPT_NAME.test(name) && isString(value))
    .map(([name]) => ({
      id: `npm:${name}`,
      label: name,
      command: `${runner} ${name}`,
      source: "package.json" as const,
    }));
});

const makeTargets = Effect.fn("WorkspaceRuns.makeTargets")(function* (root: string) {
  const raw = yield* readText(join(root, "Makefile"));
  if (raw === null) return [];
  const targets = new Set<string>();
  for (const line of raw.split("\n")) {
    const match = /^([A-Za-z0-9][A-Za-z0-9._-]*)\s*:(?!=)/u.exec(line);
    if (match?.[1] && SCRIPT_NAME.test(match[1])) targets.add(match[1]);
  }
  return [...targets].map((name) => ({
    id: `make:${name}`,
    label: name,
    command: `make ${name}`,
    source: "Makefile" as const,
  }));
});

const composerScripts = Effect.fn("WorkspaceRuns.composerScripts")(function* (root: string) {
  const raw = yield* readText(join(root, "composer.json"));
  if (raw === null) return [];
  const parsed = yield* Effect.try({ try: () => JSON.parse(raw), catch: () => null }).pipe(
    Effect.orElseSucceed(() => null),
  );
  if (!isDynamicRecord(parsed) || !isDynamicRecord(parsed.scripts)) return [];
  return Object.keys(parsed.scripts)
    .filter((name) => SCRIPT_NAME.test(name))
    .map((name) => ({
      id: `composer:${name}`,
      label: name,
      command: `composer run ${name}`,
      source: "composer.json" as const,
    }));
});

const dotnetScripts = Effect.fn("WorkspaceRuns.dotnetScripts")(function* (root: string) {
  const entries = yield* io(() => readdir(root).catch((): string[] => []));
  if (!entries.some((name) => name.endsWith(".csproj") || name.endsWith(".sln"))) return [];
  return (["build", "test", "run"] as const).map((verb) => ({
    id: `dotnet:${verb}`,
    label: `dotnet ${verb}`,
    command: `dotnet ${verb}`,
    source: "dotnet" as const,
  }));
});
