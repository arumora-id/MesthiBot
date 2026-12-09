import {
  type AdminDecoder,
  adminRoute,
  boolean,
  count,
  fields,
  identifier,
  list,
  nullable,
  type OptionalRouteCodec,
  oneOf,
  string,
} from "./admin-wire";

export const WORKSPACE_DATABASE_CAPABILITY = "workspace-database-v1";

export const WORKSPACE_DATABASE_ROUTES = {
  state: "/v1/workspace-database/state",
  save: "/v1/workspace-database/save",
  remove: "/v1/workspace-database/remove",
  tables: "/v1/workspace-database/tables",
  query: "/v1/workspace-database/query",
} as const;

const port: AdminDecoder = (value) => {
  if (value !== null && (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 65_535))
    throw new Error("Invalid database port.");
  return value;
};

const connection = fields({
  id: identifier,
  name: string(80),
  kind: oneOf("postgres", "mysql", "sqlite"),
  host: string(255),
  port,
  database: string(128),
  user: string(128),
  credentialId: nullable(identifier),
  ssl: boolean,
  path: string(500),
  readOnly: boolean,
  production: boolean,
});

const state = fields({
  connections: list(connection, 50),
  credentials: list(fields({ id: identifier, name: string(400) }), 500),
});

const ref = fields({ agentId: identifier, connectionId: identifier });
const cell = nullable(string(1_010));

export const WORKSPACE_DATABASE_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [WORKSPACE_DATABASE_ROUTES.state, adminRoute(fields({ agentId: identifier }), state)],
  [WORKSPACE_DATABASE_ROUTES.save, adminRoute(fields({ agentId: identifier, connection }), state)],
  [WORKSPACE_DATABASE_ROUTES.remove, adminRoute(ref, state)],
  [
    WORKSPACE_DATABASE_ROUTES.tables,
    adminRoute(
      ref,
      fields({
        tables: list(fields({ schema: nullable(string(128)), name: string(256), kind: oneOf("table", "view") }), 2_000),
      }),
    ),
  ],
  [
    WORKSPACE_DATABASE_ROUTES.query,
    adminRoute(
      fields({ agentId: identifier, connectionId: identifier, sql: string(100_000), write: boolean }),
      fields({
        columns: list(string(256), 500),
        rows: list(list(cell, 500), 1_000),
        rowCount: count,
        truncated: boolean,
        durationMs: count,
        statement: oneOf("read", "write"),
      }),
    ),
  ],
]);
