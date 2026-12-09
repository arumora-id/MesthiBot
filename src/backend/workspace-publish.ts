import { randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, rename, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { isPublishTarget, PUBLISH_STATUSES, type PublishRecord, type PublishTarget } from "@mesthibot/contracts/ipc";
import { isDynamicRecord, isOneOf, isString } from "@mesthibot/contracts/runtime-values";
import { CloudflarePagesError, type CloudflarePagesInput, publishCloudflarePages } from "./cloudflare-pages-publish";
import { isMissingFileError } from "./file-errors";

const HISTORY_LIMIT = 20;
const ERROR_LIMIT = 500;

interface PublishFile {
  targets: Record<string, PublishTarget>;
  history: Record<string, PublishRecord[]>;
}

export interface WorkspacePublishOptions {
  file: string;
  publisher?: (input: CloudflarePagesInput) => ReturnType<typeof publishCloudflarePages>;
  onChange?: (agentId: string) => void;
}

export type PublishRefusal =
  | "error.agent.publishNoTarget"
  | "error.agent.publishRunning"
  | "error.agent.publishFolderMissing";

export class WorkspacePublishRefused extends Error {
  constructor(readonly reason: PublishRefusal) {
    super(reason);
  }
}

function readRecord(value: unknown): PublishRecord | null {
  if (
    !isDynamicRecord(value) ||
    !isString(value.id) ||
    !isOneOf(PUBLISH_STATUSES, value.status) ||
    !isString(value.startedAt) ||
    !isString(value.project)
  )
    return null;
  return {
    id: value.id,
    status: value.status === "running" ? "failed" : value.status,
    startedAt: value.startedAt,
    endedAt: isString(value.endedAt) ? value.endedAt : null,
    url: isString(value.url) ? value.url : null,
    error:
      value.status === "running"
        ? "MesthiBot stopped before the publish ended."
        : isString(value.error)
          ? value.error
          : null,
    files: typeof value.files === "number" ? value.files : null,
    project: value.project,
  };
}

export class WorkspacePublish {
  readonly #file: string;
  readonly #publisher: NonNullable<WorkspacePublishOptions["publisher"]>;
  readonly #onChange: WorkspacePublishOptions["onChange"];
  readonly #running = new Set<string>();
  #data: PublishFile | null = null;
  #writing: Promise<void> = Promise.resolve();

  constructor(options: WorkspacePublishOptions) {
    this.#file = options.file;
    this.#publisher = options.publisher ?? publishCloudflarePages;
    this.#onChange = options.onChange;
  }

  async #load(): Promise<PublishFile> {
    if (this.#data) return this.#data;
    const raw = await readFile(this.#file, "utf8").catch((error: unknown) => {
      if (isMissingFileError(error)) return null;
      throw error;
    });
    const parsed = raw === null ? null : JSON.parse(raw);
    const data: PublishFile = { targets: {}, history: {} };
    if (isDynamicRecord(parsed)) {
      if (isDynamicRecord(parsed.targets))
        for (const [agentId, target] of Object.entries(parsed.targets))
          if (isPublishTarget(target)) data.targets[agentId] = target;
      if (isDynamicRecord(parsed.history))
        for (const [agentId, list] of Object.entries(parsed.history))
          if (Array.isArray(list))
            data.history[agentId] = list
              .map(readRecord)
              .filter((record) => record !== null)
              .slice(0, HISTORY_LIMIT);
    }
    this.#data = data;
    return data;
  }

  #save(): Promise<void> {
    const data = this.#data;
    if (!data) return this.#writing;
    this.#writing = this.#writing.then(async () => {
      await mkdir(dirname(this.#file), { recursive: true, mode: 0o700 });
      const temporary = `${this.#file}.${randomUUID()}.tmp`;
      await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
      await rename(temporary, this.#file);
    });
    return this.#writing;
  }

  async target(agentId: string): Promise<PublishTarget | null> {
    return (await this.#load()).targets[agentId] ?? null;
  }

  async history(agentId: string): Promise<PublishRecord[]> {
    return ((await this.#load()).history[agentId] ?? []).map((record) => ({ ...record }));
  }

  async setTarget(agentId: string, target: PublishTarget | null): Promise<void> {
    const data = await this.#load();
    if (target) data.targets[agentId] = target;
    else delete data.targets[agentId];
    await this.#save();
  }

  async publish(agentId: string, workspacePath: string, token: string): Promise<PublishRecord> {
    const data = await this.#load();
    const target = data.targets[agentId];
    if (!target) throw new WorkspacePublishRefused("error.agent.publishNoTarget");
    if (this.#running.has(agentId)) throw new WorkspacePublishRefused("error.agent.publishRunning");
    const directory = resolve(workspacePath, target.directory);
    const root = await realpath(workspacePath);
    const real = await realpath(directory).catch(() => null);
    const inside = real === null ? null : relative(root, real);
    if (real === null || inside === null || inside.startsWith("..") || isAbsolute(inside))
      throw new WorkspacePublishRefused("error.agent.publishFolderMissing");
    const record: PublishRecord = {
      id: randomUUID(),
      status: "running",
      startedAt: new Date().toISOString(),
      endedAt: null,
      url: null,
      error: null,
      files: null,
      project: target.project,
    };
    data.history[agentId] = [record, ...(data.history[agentId] ?? [])].slice(0, HISTORY_LIMIT);
    this.#running.add(agentId);
    await this.#save();
    this.#onChange?.(agentId);
    void this.#publisher({ ...target, directory: real, token })
      .then(
        (result) => {
          record.status = "succeeded";
          record.url = result.url;
          record.files = result.files;
        },
        (error: unknown) => {
          record.status = "failed";
          const message =
            error instanceof CloudflarePagesError ? error.message : "The publish failed. Check the target settings.";
          record.error = message.replaceAll(token, "***").slice(0, ERROR_LIMIT);
        },
      )
      .finally(() => {
        record.endedAt = new Date().toISOString();
        this.#running.delete(agentId);
        void this.#save().finally(() => this.#onChange?.(agentId));
      });
    return { ...record };
  }
}
