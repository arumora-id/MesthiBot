import { INPUT_LIMITS } from "./input-limits";
import { type DynamicRecord, isBoolean, isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const DATABASE_KINDS = ["postgres", "mysql", "sqlite"] as const;
export type DatabaseKind = (typeof DATABASE_KINDS)[number];

export const DATABASE_QUERY_ROW_LIMIT = 1_000;
export const DATABASE_CELL_LIMIT = 1_000;
export const DATABASE_SQL_LIMIT = 100_000;

export interface DatabaseConnection {
  id: string;
  name: string;
  kind: DatabaseKind;
  host: string;
  port: number | null;
  database: string;
  user: string;
  credentialId: string | null;
  ssl: boolean;
  path: string;
  readOnly: boolean;
  production: boolean;
}

export interface DatabaseCredential {
  id: string;
  name: string;
}

export interface WorkspaceDatabaseState {
  connections: DatabaseConnection[];
  credentials: DatabaseCredential[];
}

export interface DatabaseTable {
  schema: string | null;
  name: string;
  kind: "table" | "view";
}

export type DatabaseStatementKind = "read" | "write";

export interface DatabaseQueryResult {
  columns: string[];
  rows: (string | null)[][];
  rowCount: number;
  truncated: boolean;
  durationMs: number;
  statement: DatabaseStatementKind;
}

export interface SaveDatabaseConnectionInput {
  agentId: string;
  connection: DatabaseConnection;
}

export interface DatabaseConnectionRef {
  agentId: string;
  connectionId: string;
}

export interface DatabaseQueryInput extends DatabaseConnectionRef {
  sql: string;
  write: boolean;
}

const NAME = /^[^\p{Cc}]{1,80}$/u;
const HOST = /^[A-Za-z0-9._:-]{0,255}$/u;
const PLAIN = /^[^\p{Cc}]{0,128}$/u;
const PATH = /^[^\p{Cc}]{0,500}$/u;

function bounded(value: unknown, pattern: RegExp): value is string {
  return isString(value) && pattern.test(value);
}

export function isDatabaseConnection(value: unknown): value is DatabaseConnection {
  if (
    !isDynamicRecord(value) ||
    !isString(value.id) ||
    value.id.length === 0 ||
    value.id.length > INPUT_LIMITS.identifier ||
    !bounded(value.name, NAME) ||
    !isOneOf(DATABASE_KINDS, value.kind) ||
    !bounded(value.host, HOST) ||
    !(value.port === null || (Number.isInteger(value.port) && Number(value.port) > 0 && Number(value.port) < 65_536)) ||
    !bounded(value.database, PLAIN) ||
    !bounded(value.user, PLAIN) ||
    !(
      value.credentialId === null ||
      (isString(value.credentialId) && value.credentialId.length <= INPUT_LIMITS.identifier)
    ) ||
    !isBoolean(value.ssl) ||
    !bounded(value.path, PATH) ||
    !isBoolean(value.readOnly) ||
    !isBoolean(value.production)
  )
    return false;
  if (value.kind === "sqlite") return value.path.length > 0 && !value.path.split(/[\\/]/u).includes("..");
  return value.host.length > 0;
}

function connection(value: DatabaseConnection): DatabaseConnection {
  return {
    id: value.id,
    name: value.name,
    kind: value.kind,
    host: value.host,
    port: value.port,
    database: value.database,
    user: value.user,
    credentialId: value.credentialId,
    ssl: value.ssl,
    path: value.path,
    readOnly: value.readOnly,
    production: value.production,
  };
}

export function copyDatabaseConnection(value: DatabaseConnection): DatabaseConnection {
  return connection(value);
}

function isCredential(value: unknown): value is DatabaseCredential {
  return isDynamicRecord(value) && isString(value.id) && isString(value.name);
}

function isTable(value: unknown): value is DatabaseTable {
  return (
    isDynamicRecord(value) &&
    (value.schema === null || isString(value.schema)) &&
    isString(value.name) &&
    (value.kind === "table" || value.kind === "view")
  );
}

export function decodeWorkspaceDatabaseState(value: unknown): WorkspaceDatabaseState {
  if (
    !isDynamicRecord(value) ||
    !Array.isArray(value.connections) ||
    !value.connections.every(isDatabaseConnection) ||
    !Array.isArray(value.credentials) ||
    !value.credentials.every(isCredential)
  )
    throw new Error("Invalid database state response.");
  return {
    connections: value.connections.map(connection),
    credentials: value.credentials.map((item) => ({ id: item.id, name: item.name })),
  };
}

export function decodeDatabaseTables(value: unknown): DatabaseTable[] {
  if (!Array.isArray(value) || !value.every(isTable)) throw new Error("Invalid database tables response.");
  return value.map((table) => ({ schema: table.schema, name: table.name, kind: table.kind }));
}

export function decodeDatabaseQueryResult(value: unknown): DatabaseQueryResult {
  if (
    !isDynamicRecord(value) ||
    !Array.isArray(value.columns) ||
    !value.columns.every(isString) ||
    !Array.isArray(value.rows) ||
    !value.rows.every((row) => Array.isArray(row) && row.every((cell) => cell === null || isString(cell))) ||
    typeof value.rowCount !== "number" ||
    !isBoolean(value.truncated) ||
    typeof value.durationMs !== "number" ||
    !(value.statement === "read" || value.statement === "write")
  )
    throw new Error("Invalid database query response.");
  return {
    columns: value.columns,
    rows: value.rows,
    rowCount: value.rowCount,
    truncated: value.truncated,
    durationMs: value.durationMs,
    statement: value.statement,
  };
}

function agentIdOf(value: DynamicRecord): string {
  if (!isString(value.agentId) || value.agentId.length === 0 || value.agentId.length > INPUT_LIMITS.identifier)
    throw new Error("Invalid agent.");
  return value.agentId;
}

export function parseSaveDatabaseConnectionInput(value: unknown): SaveDatabaseConnectionInput {
  if (!isDynamicRecord(value) || !isDatabaseConnection(value.connection))
    throw new Error("Invalid database connection.");
  return { agentId: agentIdOf(value), connection: connection(value.connection) };
}

export function parseDatabaseConnectionRef(value: unknown): DatabaseConnectionRef {
  if (!isDynamicRecord(value) || !isString(value.connectionId) || value.connectionId.length === 0)
    throw new Error("Invalid database connection request.");
  return { agentId: agentIdOf(value), connectionId: value.connectionId };
}

export function parseDatabaseQueryInput(value: unknown): DatabaseQueryInput {
  if (
    !isDynamicRecord(value) ||
    !isString(value.sql) ||
    value.sql.trim().length === 0 ||
    value.sql.length > DATABASE_SQL_LIMIT ||
    !isBoolean(value.write)
  )
    throw new Error("Invalid database query.");
  return { ...parseDatabaseConnectionRef(value), sql: value.sql, write: value.write };
}
