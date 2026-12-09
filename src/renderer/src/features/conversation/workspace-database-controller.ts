import { classifySql } from "@mesthibot/contracts/database-sql";
import type {
  DatabaseConnection,
  DatabaseConnectionRef,
  DatabaseQueryInput,
  DatabaseQueryResult,
  DatabaseTable,
  SaveDatabaseConnectionInput,
  WorkspaceDatabaseState,
} from "@mesthibot/contracts/ipc";
import { createEffect, createSignal, untrack } from "solid-js";

export interface WorkspaceDatabaseApi {
  workspaceDatabaseState(agentId: string): Promise<WorkspaceDatabaseState>;
  saveDatabaseConnection(input: SaveDatabaseConnectionInput): Promise<WorkspaceDatabaseState>;
  removeDatabaseConnection(input: DatabaseConnectionRef): Promise<WorkspaceDatabaseState>;
  databaseTables(input: DatabaseConnectionRef): Promise<DatabaseTable[]>;
  databaseQuery(input: DatabaseQueryInput): Promise<DatabaseQueryResult>;
}

interface WorkspaceDatabaseControllerOptions {
  api: () => WorkspaceDatabaseApi | null;
  agentId: () => string | null;
  shown: () => boolean;
}

function quoteName(table: DatabaseTable, kind: DatabaseConnection["kind"] | undefined): string {
  const quote = (name: string) =>
    kind === "mysql" ? `\`${name.replaceAll("`", "``")}\`` : `"${name.replaceAll('"', '""')}"`;
  return table.schema && kind === "postgres" ? `${quote(table.schema)}.${quote(table.name)}` : quote(table.name);
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function createWorkspaceDatabaseController(options: WorkspaceDatabaseControllerOptions) {
  const [state, setState] = createSignal<WorkspaceDatabaseState | undefined>(undefined);
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [tables, setTables] = createSignal<DatabaseTable[] | null>(null);
  const [result, setResult] = createSignal<DatabaseQueryResult | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [sql, setSql] = createSignal("");
  const [confirmWrite, setConfirmWrite] = createSignal(false);

  const connection = () => state()?.connections.find((entry) => entry.id === selectedId()) ?? null;

  function loadTables(): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    const connectionId = untrack(selectedId);
    setTables(null);
    if (!api || !agentId || !connectionId) return;
    void api.databaseTables({ agentId, connectionId }).then(
      (next) => {
        if (untrack(selectedId) === connectionId) setTables(next);
      },
      (cause: unknown) => setError(message(cause)),
    );
  }

  function applyState(next: WorkspaceDatabaseState): void {
    setState(next);
    const current = untrack(selectedId);
    if (!current || !next.connections.some((entry) => entry.id === current)) {
      setSelectedId(next.connections[0]?.id ?? null);
      setResult(null);
    }
    loadTables();
  }

  function refresh(): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    void api.workspaceDatabaseState(agentId).then(
      (next) => {
        if (untrack(options.agentId) === agentId) applyState(next);
      },
      (cause: unknown) => setError(message(cause)),
    );
  }

  createEffect(
    () => (options.shown() ? options.agentId() : null),
    (agentId) => {
      if (!agentId) return;
      setState(undefined);
      setSelectedId(null);
      setResult(null);
      setError(null);
      refresh();
    },
  );

  function execute(write: boolean): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    const connectionId = untrack(selectedId);
    const text = untrack(sql);
    if (!api || !agentId || !connectionId || text.trim().length === 0) return;
    setBusy(true);
    setError(null);
    setConfirmWrite(false);
    void api
      .databaseQuery({ agentId, connectionId, sql: text, write })
      .then(setResult, (cause: unknown) => setError(message(cause)))
      .finally(() => setBusy(false));
  }

  function run(): void {
    let kind: ReturnType<typeof classifySql>;
    try {
      kind = classifySql(untrack(sql));
    } catch (cause) {
      setError(message(cause));
      return;
    }
    if (kind === "write") setConfirmWrite(true);
    else execute(false);
  }

  function manage(operation: (api: WorkspaceDatabaseApi, agentId: string) => Promise<WorkspaceDatabaseState>): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    setBusy(true);
    setError(null);
    void operation(api, agentId)
      .then(applyState, (cause: unknown) => setError(message(cause)))
      .finally(() => setBusy(false));
  }

  return {
    state,
    selectedId,
    tables,
    result,
    error,
    busy,
    sql,
    confirmWrite,
    setSql,
    select: (connectionId: string) => {
      setSelectedId(connectionId);
      setResult(null);
      setConfirmWrite(false);
      loadTables();
    },
    run,
    confirm: () => execute(true),
    cancelWrite: () => setConfirmWrite(false),
    openTable: (table: DatabaseTable) => {
      setSql(`SELECT * FROM ${quoteName(table, connection()?.kind)} LIMIT 100`);
      execute(false);
    },
    save: (next: DatabaseConnection) =>
      manage(async (api, agentId) => {
        const saved = await api.saveDatabaseConnection({ agentId, connection: next });
        setSelectedId(next.id);
        return saved;
      }),
    remove: (connectionId: string) => manage((api, agentId) => api.removeDatabaseConnection({ agentId, connectionId })),
  };
}
