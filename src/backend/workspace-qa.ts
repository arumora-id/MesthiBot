import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  copyQaItem,
  isQaItem,
  QA_LIMITS,
  type QaItem,
  type QaItemDraft,
  type QaStatus,
  qaGate,
  type WorkspaceQaState,
} from "@mesthibot/contracts/ipc";
import { isDynamicRecord } from "@mesthibot/contracts/runtime-values";
import { isMissingFileError } from "./file-errors";

export const QA_FILE = join(".mesthibot", "qa.json");

export class WorkspaceQaRefused extends Error {}

export class WorkspaceQa {
  readonly #locks = new Map<string, Promise<unknown>>();

  #file(workspacePath: string): string {
    return join(workspacePath, QA_FILE);
  }

  async #read(workspacePath: string): Promise<QaItem[]> {
    const raw = await readFile(this.#file(workspacePath), "utf8").catch((error: unknown) => {
      if (isMissingFileError(error)) return null;
      throw error;
    });
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!isDynamicRecord(parsed) || !Array.isArray(parsed.items))
      throw new WorkspaceQaRefused("The QA file .mesthibot/qa.json is not valid.");
    return parsed.items.filter(isQaItem).map(copyQaItem).slice(0, QA_LIMITS.items);
  }

  async #write(workspacePath: string, items: QaItem[]): Promise<void> {
    const file = this.#file(workspacePath);
    await mkdir(join(workspacePath, ".mesthibot"), { recursive: true });
    const temporary = `${file}.${randomUUID()}.tmp`;
    await writeFile(temporary, `${JSON.stringify({ version: 1, items }, null, 2)}\n`);
    await rename(temporary, file);
  }

  #change(workspacePath: string, update: (items: QaItem[]) => QaItem[]): Promise<WorkspaceQaState> {
    const previous = this.#locks.get(workspacePath) ?? Promise.resolve();
    const next = previous
      .catch(() => undefined)
      .then(async () => {
        const items = update(await this.#read(workspacePath));
        await this.#write(workspacePath, items);
        return { items, gate: qaGate(items) };
      });
    this.#locks.set(workspacePath, next);
    return next;
  }

  async state(workspacePath: string): Promise<WorkspaceQaState> {
    const items = await this.#read(workspacePath);
    return { items, gate: qaGate(items) };
  }

  save(workspacePath: string, draft: QaItemDraft): Promise<WorkspaceQaState> {
    return this.#change(workspacePath, (items) => {
      const now = new Date().toISOString();
      const index = items.findIndex((item) => item.id === draft.id);
      if (index === -1) {
        if (items.length >= QA_LIMITS.items) throw new WorkspaceQaRefused("The checklist is full (500 items).");
        return [...items, { ...draft, status: "untested", tester: null, note: "", updatedAt: now }];
      }
      const current = items[index];
      if (!current) return items;
      const changed = current.steps !== draft.steps || current.expected !== draft.expected;
      const updated: QaItem = {
        ...current,
        ...draft,
        ...(changed ? { status: "untested" as const, tester: null } : {}),
        updatedAt: now,
      };
      return items.map((item, position) => (position === index ? updated : item));
    });
  }

  setStatus(
    workspacePath: string,
    itemId: string,
    status: QaStatus,
    note: string,
    tester: string,
  ): Promise<WorkspaceQaState> {
    return this.#change(workspacePath, (items) => {
      if (!items.some((item) => item.id === itemId)) throw new WorkspaceQaRefused("This QA item does not exist.");
      return items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status,
              note,
              tester: status === "untested" ? null : tester.slice(0, QA_LIMITS.tester),
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
    });
  }

  remove(workspacePath: string, itemId: string): Promise<WorkspaceQaState> {
    return this.#change(workspacePath, (items) => items.filter((item) => item.id !== itemId));
  }
}
