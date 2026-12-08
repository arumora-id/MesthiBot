import { execFile } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { isDynamicRecord, isString } from "@mesthibot/contracts/runtime-values";
import { Effect, Schema } from "effect";
import { causeHelpers } from "./effect-boundary";
import { isMissingFileError } from "./file-errors";
import { isPathInside } from "./path-containment";

const execFileAsync = promisify(execFile);

export class WorkspaceChangesError extends Schema.TaggedError<WorkspaceChangesError>()("WorkspaceChangesError", {
  cause: Schema.Unknown,
}) {}

const { io } = causeHelpers(WorkspaceChangesError);

export type WorkspaceChangeStatus = "added" | "modified" | "deleted";

export interface WorkspaceChangedFile {
  path: string;
  status: WorkspaceChangeStatus;
}

export interface WorkspaceTurnChanges {
  agentId: string;
  turnId: string;
  startedAt: string;
  files: WorkspaceChangedFile[];
  truncated: boolean;
  committable: boolean;
}

interface TurnSnapshot {
  turnId: string;
  tree: string;
  startedAt: string;
}

const DEFAULT_EXCLUDES = [".git/", "node_modules/", ".venv/", "__pycache__/", ".next/", "dist/", "build/"];
const GIT_TIMEOUT_MS = 30_000;
const MAX_LISTED_FILES = 500;
const MAX_DIFF_BYTES = 256 * 1024;
const MAX_BUFFER = 8 * 1024 * 1024;

export interface WorkspaceChangesOptions {
  stateRoot: string;
}

export class WorkspaceChanges {
  readonly #stateRoot: string;

  constructor(options: WorkspaceChangesOptions) {
    this.#stateRoot = options.stateRoot;
  }

  readonly recordTurnStart = Effect.fn("WorkspaceChanges.recordTurnStart")(function* (
    this: WorkspaceChanges,
    agentId: string,
    workspacePath: string,
    turnId: string,
  ) {
    const gitDir = yield* this.#ensureShadow(agentId);
    const tree = yield* this.#writeTree(gitDir, workspacePath, agentId);
    const snapshot: TurnSnapshot = { turnId, tree, startedAt: new Date().toISOString() };
    yield* io(() =>
      execFileAsync("git", ["--git-dir", gitDir, "update-ref", `refs/mesthibot/turns/${safeRef(turnId)}`, tree], {
        timeout: GIT_TIMEOUT_MS,
      }).catch(() => undefined),
    );
    yield* io(() => writeFile(this.#latestFile(agentId), `${JSON.stringify(snapshot)}\n`, { mode: 0o600 }));
    return snapshot;
  });

  readonly latestChanges = Effect.fn("WorkspaceChanges.latestChanges")(function* (
    this: WorkspaceChanges,
    agentId: string,
    workspacePath: string,
  ) {
    const snapshot = yield* this.#latest(agentId);
    if (!snapshot) return null;
    const gitDir = yield* this.#ensureShadow(agentId);
    const current = yield* this.#writeTree(gitDir, workspacePath, agentId);
    const output = yield* git(gitDir, workspacePath, [
      "diff",
      "--name-status",
      "--no-renames",
      "-z",
      snapshot.tree,
      current,
    ]);
    const files = parseNameStatus(output);
    const committable = yield* isGitRepository(workspacePath);
    const changes: WorkspaceTurnChanges = {
      agentId,
      turnId: snapshot.turnId,
      startedAt: snapshot.startedAt,
      files: files.slice(0, MAX_LISTED_FILES),
      truncated: files.length > MAX_LISTED_FILES,
      committable,
    };
    return changes;
  });

  readonly fileDiff = Effect.fn("WorkspaceChanges.fileDiff")(function* (
    this: WorkspaceChanges,
    agentId: string,
    workspacePath: string,
    path: string,
  ) {
    assertRelativeInside(workspacePath, path);
    const snapshot = yield* this.#latest(agentId);
    if (!snapshot) return "";
    const gitDir = yield* this.#ensureShadow(agentId);
    const current = yield* this.#writeTree(gitDir, workspacePath, agentId);
    const diff = yield* git(gitDir, workspacePath, [
      "diff",
      "--no-color",
      "--no-renames",
      snapshot.tree,
      current,
      "--",
      path,
    ]);
    return diff.length > MAX_DIFF_BYTES ? `${diff.slice(0, MAX_DIFF_BYTES)}\n…` : diff;
  });

  readonly undoTurn = Effect.fn("WorkspaceChanges.undoTurn")(function* (
    this: WorkspaceChanges,
    agentId: string,
    workspacePath: string,
    turnId: string,
  ) {
    const snapshot = yield* this.#latest(agentId);
    if (!snapshot || snapshot.turnId !== turnId) return 0;
    const gitDir = yield* this.#ensureShadow(agentId);
    const current = yield* this.#writeTree(gitDir, workspacePath, agentId);
    const files = parseNameStatus(
      yield* git(gitDir, workspacePath, ["diff", "--name-status", "--no-renames", "-z", snapshot.tree, current]),
    );
    for (const file of files) {
      assertRelativeInside(workspacePath, file.path);
      if (file.status === "added") {
        yield* io(() => rm(join(workspacePath, file.path), { force: true }));
      } else {
        yield* git(gitDir, workspacePath, ["checkout", snapshot.tree, "--", file.path], true);
      }
    }
    return files.length;
  });

  readonly commitWorkspace = Effect.fn("WorkspaceChanges.commitWorkspace")(function* (
    this: WorkspaceChanges,
    workspacePath: string,
    message: string,
  ) {
    if (!(yield* isGitRepository(workspacePath))) return null;
    const subject = message.trim().slice(0, 500) || "Changes from MesthiBot agent";
    yield* io(() => execFileAsync("git", ["-C", workspacePath, "add", "-A"], { timeout: GIT_TIMEOUT_MS }));
    yield* io(() =>
      execFileAsync("git", ["-C", workspacePath, "commit", "--no-verify", "-m", subject], {
        timeout: GIT_TIMEOUT_MS,
        maxBuffer: MAX_BUFFER,
      }),
    );
    const { stdout } = yield* io(() =>
      execFileAsync("git", ["-C", workspacePath, "rev-parse", "HEAD"], { timeout: GIT_TIMEOUT_MS }),
    );
    return stdout.trim();
  });

  readonly #ensureShadow = Effect.fn("WorkspaceChanges.ensureShadow")(function* (
    this: WorkspaceChanges,
    agentId: string,
  ) {
    const gitDir = join(this.#stateRoot, `${safeRef(agentId)}.git`);
    const exists = yield* io(() =>
      readFile(join(gitDir, "HEAD"), "utf8").then(
        () => true,
        (error: unknown) => {
          if (isMissingFileError(error)) return false;
          throw error;
        },
      ),
    );
    if (exists) return gitDir;
    yield* io(() => mkdir(this.#stateRoot, { recursive: true, mode: 0o700 }));
    yield* io(() => execFileAsync("git", ["init", "--quiet", "--bare", gitDir], { timeout: GIT_TIMEOUT_MS }));
    yield* io(() =>
      execFileAsync("git", ["--git-dir", gitDir, "config", "core.bare", "false"], { timeout: GIT_TIMEOUT_MS }),
    );
    yield* io(() => mkdir(join(gitDir, "info"), { recursive: true }));
    yield* io(() => writeFile(join(gitDir, "info", "exclude"), `${DEFAULT_EXCLUDES.join("\n")}\n`));
    return gitDir;
  });

  readonly #writeTree = Effect.fn("WorkspaceChanges.writeTree")(function* (
    this: WorkspaceChanges,
    gitDir: string,
    workspacePath: string,
    agentId: string,
  ) {
    const index = join(this.#stateRoot, `${safeRef(agentId)}.index`);
    yield* io(() => rm(index, { force: true }));
    yield* gitWithIndex(gitDir, workspacePath, index, ["add", "-A", "--", "."]);
    const tree = yield* gitWithIndex(gitDir, workspacePath, index, ["write-tree"]);
    yield* io(() => rm(index, { force: true }));
    return tree.trim();
  });

  readonly #latest = Effect.fn("WorkspaceChanges.latest")(function* (this: WorkspaceChanges, agentId: string) {
    const raw = yield* io(() =>
      readFile(this.#latestFile(agentId), "utf8").catch((error: unknown) => {
        if (isMissingFileError(error)) return null;
        throw error;
      }),
    );
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isTurnSnapshot(parsed) ? parsed : null;
  });

  #latestFile(agentId: string): string {
    return join(this.#stateRoot, `${safeRef(agentId)}.latest.json`);
  }
}

function isTurnSnapshot(value: unknown): value is TurnSnapshot {
  return isDynamicRecord(value) && isString(value.turnId) && isString(value.tree) && isString(value.startedAt);
}

function safeRef(value: string): string {
  return value.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120);
}

function assertRelativeInside(root: string, path: string): void {
  if (path.startsWith("/") || path.includes("\0") || !isPathInside(root, join(root, path))) {
    throw new Error("The path is outside the workspace.");
  }
}

function parseNameStatus(output: string): WorkspaceChangedFile[] {
  const parts = output.split("\0").filter((part) => part.length > 0);
  const files: WorkspaceChangedFile[] = [];
  for (let index = 0; index + 1 < parts.length; index += 2) {
    const code = parts[index];
    const path = parts[index + 1];
    if (code === undefined || path === undefined) continue;
    const status: WorkspaceChangeStatus = code.startsWith("A")
      ? "added"
      : code.startsWith("D")
        ? "deleted"
        : "modified";
    files.push({ path, status });
  }
  return files;
}

function git(gitDir: string, workTree: string, args: readonly string[], allowFailure = false) {
  return io(() =>
    execFileAsync("git", ["--git-dir", gitDir, "--work-tree", workTree, ...args], {
      cwd: workTree,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: MAX_BUFFER,
    }).then(
      (result) => result.stdout,
      (error: unknown) => {
        if (allowFailure) return "";
        throw error;
      },
    ),
  );
}

function gitWithIndex(gitDir: string, workTree: string, index: string, args: readonly string[]) {
  return io(() =>
    execFileAsync("git", ["--git-dir", gitDir, "--work-tree", workTree, ...args], {
      cwd: workTree,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: MAX_BUFFER,
      env: { ...process.env, GIT_INDEX_FILE: index },
    }).then((result) => result.stdout),
  );
}

function isGitRepository(path: string) {
  return io(() =>
    execFileAsync("git", ["-C", path, "rev-parse", "--is-inside-work-tree"], { timeout: GIT_TIMEOUT_MS }).then(
      (result) => result.stdout.trim() === "true",
      () => false,
    ),
  );
}
