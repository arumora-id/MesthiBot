import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { copyDatabaseConnection, type DatabaseConnection, isDatabaseConnection } from "@mesthibot/contracts/ipc";
import { isDynamicRecord } from "@mesthibot/contracts/runtime-values";
import { isMissingFileError } from "./file-errors";

const CONNECTION_LIMIT = 50;

export class WorkspaceDatabases {
  readonly #file: string;
  #data: Record<string, DatabaseConnection[]> | null = null;
  #writing: Promise<void> = Promise.resolve();

  constructor(file: string) {
    this.#file = file;
  }

  async #load(): Promise<Record<string, DatabaseConnection[]>> {
    if (this.#data) return this.#data;
    const raw = await readFile(this.#file, "utf8").catch((error: unknown) => {
      if (isMissingFileError(error)) return null;
      throw error;
    });
    const parsed = raw === null ? null : JSON.parse(raw);
    const data: Record<string, DatabaseConnection[]> = {};
    if (isDynamicRecord(parsed) && isDynamicRecord(parsed.connections))
      for (const [agentId, list] of Object.entries(parsed.connections))
        if (Array.isArray(list)) data[agentId] = list.filter(isDatabaseConnection).map(copyDatabaseConnection);
    this.#data = data;
    return data;
  }

  #save(): Promise<void> {
    const data = this.#data;
    if (!data) return this.#writing;
    this.#writing = this.#writing.then(async () => {
      await mkdir(dirname(this.#file), { recursive: true, mode: 0o700 });
      const temporary = `${this.#file}.${randomUUID()}.tmp`;
      await writeFile(temporary, `${JSON.stringify({ connections: data }, null, 2)}\n`, { mode: 0o600 });
      await rename(temporary, this.#file);
    });
    return this.#writing;
  }

  async list(agentId: string): Promise<DatabaseConnection[]> {
    return ((await this.#load())[agentId] ?? []).map(copyDatabaseConnection);
  }

  async get(agentId: string, connectionId: string): Promise<DatabaseConnection | null> {
    const found = ((await this.#load())[agentId] ?? []).find((connection) => connection.id === connectionId);
    return found ? copyDatabaseConnection(found) : null;
  }

  async save(agentId: string, connection: DatabaseConnection): Promise<void> {
    const data = await this.#load();
    const list = data[agentId] ?? [];
    const index = list.findIndex((entry) => entry.id === connection.id);
    if (index === -1 && list.length >= CONNECTION_LIMIT) throw new Error("This agent has too many connections.");
    if (index === -1) list.push(copyDatabaseConnection(connection));
    else list[index] = copyDatabaseConnection(connection);
    data[agentId] = list;
    await this.#save();
  }

  async remove(agentId: string, connectionId: string): Promise<void> {
    const data = await this.#load();
    data[agentId] = (data[agentId] ?? []).filter((connection) => connection.id !== connectionId);
    await this.#save();
  }
}
