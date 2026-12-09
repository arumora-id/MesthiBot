import { DatabaseSync } from "node:sqlite";
import {
  DATABASE_CELL_LIMIT,
  DATABASE_QUERY_ROW_LIMIT,
  type DatabaseConnection,
  type DatabaseQueryResult,
  type DatabaseStatementKind,
  type DatabaseTable,
} from "@mesthibot/contracts/ipc";
import mysql from "mysql2/promise";
import pg from "pg";

const CONNECT_TIMEOUT_MS = 10_000;
const QUERY_TIMEOUT_MS = 30_000;
const TABLE_LIMIT = 2_000;

export interface DatabaseSecret {
  user: string;
  password: string;
}

export interface DatabaseTarget {
  connection: DatabaseConnection;
  secret: DatabaseSecret | null;
  sqlitePath: string | null;
}

function arrayRows(value: unknown): unknown[][] {
  return Array.isArray(value) ? value.filter((row) => Array.isArray(row)) : [];
}

function cell(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  let text: string;
  if (value instanceof Date) text = Number.isNaN(value.getTime()) ? String(value) : value.toISOString();
  else if (value instanceof Uint8Array) text = `<${value.byteLength} bytes>`;
  else if (typeof value === "bigint") text = value.toString();
  else if (typeof value === "object") text = JSON.stringify(value) ?? "";
  else text = String(value);
  return text.length > DATABASE_CELL_LIMIT ? `${text.slice(0, DATABASE_CELL_LIMIT)}…` : text;
}

function result(
  columns: string[],
  rows: unknown[][],
  total: number,
  started: number,
  statement: DatabaseStatementKind,
): DatabaseQueryResult {
  return {
    columns,
    rows: rows.slice(0, DATABASE_QUERY_ROW_LIMIT).map((row) => row.map(cell)),
    rowCount: total,
    truncated: total > DATABASE_QUERY_ROW_LIMIT,
    durationMs: Math.round(performance.now() - started),
    statement,
  };
}

async function withPostgres<T>(target: DatabaseTarget, run: (client: pg.Client) => Promise<T>): Promise<T> {
  const { connection, secret } = target;
  const client = new pg.Client({
    host: connection.host,
    port: connection.port ?? 5432,
    database: connection.database || undefined,
    user: secret?.user || connection.user || undefined,
    password: secret?.password,
    ssl: connection.ssl ? { rejectUnauthorized: true } : undefined,
    connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
    statement_timeout: QUERY_TIMEOUT_MS,
    application_name: "MesthiBot",
  });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function withMysql<T>(target: DatabaseTarget, run: (client: mysql.Connection) => Promise<T>): Promise<T> {
  const { connection, secret } = target;
  const client = await mysql.createConnection({
    host: connection.host,
    port: connection.port ?? 3306,
    database: connection.database || undefined,
    user: secret?.user || connection.user || undefined,
    password: secret?.password,
    ssl: connection.ssl ? { rejectUnauthorized: true } : undefined,
    connectTimeout: CONNECT_TIMEOUT_MS,
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
    multipleStatements: false,
  });
  try {
    return await run(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

function withSqlite<T>(target: DatabaseTarget, readOnly: boolean, run: (database: DatabaseSync) => T): T {
  if (!target.sqlitePath) throw new Error("The SQLite file is missing.");
  const database = new DatabaseSync(target.sqlitePath, { readOnly, timeout: QUERY_TIMEOUT_MS });
  try {
    return run(database);
  } finally {
    database.close();
  }
}

export async function listTables(target: DatabaseTarget): Promise<DatabaseTable[]> {
  const kind = target.connection.kind;
  if (kind === "sqlite")
    return withSqlite(target, true, (database) =>
      database
        .prepare(
          `SELECT name, type FROM sqlite_schema WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY name LIMIT ${TABLE_LIMIT}`,
        )
        .all()
        .map((row) => ({ schema: null, name: String(row.name), kind: row.type === "view" ? "view" : "table" })),
    );
  if (kind === "postgres")
    return withPostgres(target, async (client) => {
      const rows = await client.query<{ table_schema: string; table_name: string; table_type: string }>(
        `SELECT table_schema, table_name, table_type FROM information_schema.tables
         WHERE table_schema NOT IN ('pg_catalog', 'information_schema') ORDER BY table_schema, table_name LIMIT ${TABLE_LIMIT}`,
      );
      return rows.rows.map((row) => ({
        schema: row.table_schema,
        name: row.table_name,
        kind: row.table_type === "VIEW" ? "view" : "table",
      }));
    });
  return withMysql(target, async (client) => {
    const [rows] = await client.query({
      sql: `SELECT TABLE_SCHEMA AS s, TABLE_NAME AS n, TABLE_TYPE AS t FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME LIMIT ${TABLE_LIMIT}`,
      rowsAsArray: true,
    });
    return arrayRows(rows).map((row) => ({
      schema: String(row[0]),
      name: String(row[1]),
      kind: row[2] === "VIEW" ? ("view" as const) : ("table" as const),
    }));
  });
}

export async function runQuery(
  target: DatabaseTarget,
  sql: string,
  statement: DatabaseStatementKind,
): Promise<DatabaseQueryResult> {
  const started = performance.now();
  const kind = target.connection.kind;
  const readOnly = statement === "read";
  if (kind === "sqlite")
    return withSqlite(target, readOnly, (database) => {
      const prepared = database.prepare(sql);
      if (!readOnly && prepared.columns().length === 0) {
        const change = prepared.run();
        return result([], [], Number(change.changes), started, statement);
      }
      prepared.setReturnArrays(true);
      const columns = prepared.columns().map((column) => column.name);
      const rows: unknown[][] = [];
      let total = 0;
      for (const row of prepared.iterate()) {
        total += 1;
        if (rows.length < DATABASE_QUERY_ROW_LIMIT && Array.isArray(row)) rows.push(row);
        if (total > DATABASE_QUERY_ROW_LIMIT) break;
      }
      return result(columns, rows, total, started, statement);
    });
  if (kind === "postgres")
    return withPostgres(target, async (client) => {
      await client.query(readOnly ? "BEGIN READ ONLY" : "BEGIN");
      try {
        const answer = await client.query({ text: sql, rowMode: "array" });
        await client.query(readOnly ? "ROLLBACK" : "COMMIT");
        const columns = (answer.fields ?? []).map((field) => field.name);
        const rows: unknown[][] = answer.rows ?? [];
        return result(columns, rows, columns.length > 0 ? rows.length : (answer.rowCount ?? 0), started, statement);
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
      }
    });
  return withMysql(target, async (client) => {
    await client.query(`SET SESSION MAX_EXECUTION_TIME = ${QUERY_TIMEOUT_MS}`).catch(() => undefined);
    await client.query(readOnly ? "START TRANSACTION READ ONLY" : "START TRANSACTION");
    try {
      const [answer, fields] = await client.query({ sql, rowsAsArray: true });
      await client.query(readOnly ? "ROLLBACK" : "COMMIT");
      if (!Array.isArray(answer)) {
        const affected = "affectedRows" in answer ? Number(answer.affectedRows) : 0;
        return result([], [], affected, started, statement);
      }
      const columns = (fields ?? []).map((field) => field.name);
      const rows = arrayRows(answer);
      return result(columns, rows, rows.length, started, statement);
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    }
  });
}
