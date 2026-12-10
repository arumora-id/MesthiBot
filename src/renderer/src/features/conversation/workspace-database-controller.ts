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

export type DatabaseViewMode = "data" | "sql" | "structure";

const PAGE_SIZE = 50;

function literal(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function structureSql(table: DatabaseTable, kind: DatabaseConnection["kind"] | undefined): string {
  if (kind === "sqlite")
    return `SELECT name, type, "notnull" AS not_null, dflt_value AS default_value, pk AS primary_key FROM pragma_table_info(${literal(table.name)})`;
  const schema = table.schema ? literal(table.schema) : kind === "mysql" ? "DATABASE()" : "current_schema()";
  return `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = ${schema} AND table_name = ${literal(table.name)} ORDER BY ordinal_position`;
}

function whereClause(filter: string): string {
  const text = filter.trim().replace(/^where\s+/iu, "");
  return text.length > 0 ? ` WHERE ${text}` : "";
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
  const [mode, setMode] = createSignal<DatabaseViewMode>("data");
  const [table, setTable] = createSignal<DatabaseTable | null>(null);
  const [filter, setFilter] = createSignal("");
  const [page, setPage] = createSignal(0);
  const [total, setTotal] = createSignal<number | null>(null);
  const [data, setData] = createSignal<DatabaseQueryResult | null>(null);
  const [structure, setStructure] = createSignal<DatabaseQueryResult | null>(null);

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

  function read(text: string): Promise<DatabaseQueryResult> | null {
    const api = options.api();
    const agentId = untrack(options.agentId);
    const connectionId = untrack(selectedId);
    if (!api || !agentId || !connectionId) return null;
    return api.databaseQuery({ agentId, connectionId, sql: text, write: false });
  }

  function loadData(): void {
    const current = untrack(table);
    if (!current) return;
    const name = quoteName(current, untrack(connection)?.kind);
    const where = whereClause(untrack(filter));
    const offset = untrack(page) * PAGE_SIZE;
    const rows = read(`SELECT * FROM ${name}${where} LIMIT ${PAGE_SIZE} OFFSET ${offset}`);
    if (!rows) return;
    setBusy(true);
    setError(null);
    void rows
      .then(
        (next) => {
          if (untrack(table) === current) setData(next);
        },
        (cause: unknown) => setError(message(cause)),
      )
      .finally(() => setBusy(false));
    void read(`SELECT COUNT(*) FROM ${name}${where}`)?.then(
      (counted) => {
        const value = Number(counted.rows[0]?.[0]);
        if (untrack(table) === current) setTotal(Number.isFinite(value) ? value : null);
      },
      () => setTotal(null),
    );
  }

  function loadStructure(): void {
    const current = untrack(table);
    if (!current) return;
    const query = read(structureSql(current, untrack(connection)?.kind));
    if (!query) return;
    setStructure(null);
    void query.then(
      (next) => {
        if (untrack(table) === current) setStructure(next);
      },
      (cause: unknown) => setError(message(cause)),
    );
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
    mode,
    table,
    filter,
    page,
    pageSize: PAGE_SIZE,
    total,
    data,
    structure,
    select: (connectionId: string) => {
      setSelectedId(connectionId);
      setResult(null);
      setConfirmWrite(false);
      setTable(null);
      setData(null);
      setStructure(null);
      setTotal(null);
      loadTables();
    },
    setMode: (next: DatabaseViewMode) => {
      setMode(next);
      if (next === "structure" && untrack(structure) === null) loadStructure();
    },
    applyFilter: (next: string) => {
      setFilter(next);
      setPage(0);
      loadData();
    },
    goToPage: (next: number) => {
      setPage(Math.max(0, next));
      loadData();
    },
    run,
    confirm: () => execute(true),
    cancelWrite: () => setConfirmWrite(false),
    openTable: (next: DatabaseTable) => {
      setTable(next);
      setFilter("");
      setPage(0);
      setTotal(null);
      setData(null);
      setStructure(null);
      setSql(`SELECT * FROM ${quoteName(next, connection()?.kind)} LIMIT 100`);
      if (untrack(mode) === "sql") setMode("data");
      loadData();
      if (untrack(mode) === "structure") loadStructure();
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
