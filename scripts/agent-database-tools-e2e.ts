import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { AgentSummary, DatabaseConnection, DatabaseQueryResult } from "@mesthibot/contracts/ipc";
import { Effect } from "effect";
import type { ToolApprovalDecision } from "../src/backend/agent/attention-registry";
import {
  type AgentDatabaseTools,
  type DatabaseToolDecision,
  handleDatabaseTool,
} from "../src/backend/agent/database-tools";
import type { MesthiBotToolResponse } from "../src/backend/agent/routine-tools";
import { createAgentToolPolicyAccess } from "../src/main/agent-tool-policy-access";

const OUT = resolve(import.meta.dirname, "../.mesthibot-build/agent-database-tools-e2e");

const base: DatabaseConnection = {
  id: "shop",
  name: "Shop",
  kind: "postgres",
  host: "db",
  port: 5432,
  database: "shop",
  user: "",
  credentialId: null,
  ssl: false,
  path: "",
  readOnly: false,
  production: true,
};
const connections = [base, { ...base, id: "ro", name: "Reports", readOnly: true, production: false }];
const ran: { sql: string; write: boolean }[] = [];
let readDecision: DatabaseToolDecision = "allow";
const tools: AgentDatabaseTools = {
  connections: async () => connections,
  tables: async () => [{ schema: "public", name: "customers", kind: "table" }],
  query: async (_agentId, _connectionId, sql, write): Promise<DatabaseQueryResult> => {
    ran.push({ sql, write });
    const rows = Array.from({ length: 250 }, (_, index) => [String(index)]);
    return {
      columns: ["id"],
      rows,
      rowCount: 250,
      truncated: false,
      durationMs: 1,
      statement: write ? "write" : "read",
    };
  },
  decision: (_agentId, tool) => (tool === "database.write" ? "ask" : readDecision),
};

const approvals: string[] = [];
let answer: ToolApprovalDecision = "accept";
const call = (tool: string, args: unknown, options: { tools?: AgentDatabaseTools | null } = {}) =>
  Effect.runPromise(
    handleDatabaseTool(
      { threadId: "t", turnId: "u", callId: "c", namespace: "mesthibot", tool, arguments: args },
      "agent-dev",
      {
        tools: options.tools === undefined ? tools : options.tools,
        approve: (reason) =>
          Effect.sync(() => {
            approvals.push(reason);
            return answer;
          }),
      },
    ),
  );
const body = (response: MesthiBotToolResponse | null) => {
  assert.ok(response);
  return { success: response.success, value: JSON.parse(response.contentItems[0]?.text ?? "{}") };
};

assert.equal(await call("query_data", {}), null);
const listed = body(await call("list_databases", {}));
assert.equal(listed.success, true);
assert.deepEqual(
  listed.value.databases.map((entry: { connectionId: string }) => entry.connectionId),
  ["shop", "ro"],
);
assert.equal(body(await call("database_tables", { connectionId: "shop" })).value.tables[0].name, "customers");

const read = body(await call("database_query", { connectionId: "shop", sql: "SELECT id FROM customers" }));
assert.equal(read.success, true);
assert.equal(read.value.rows.length, 200);
assert.equal(read.value.truncated, true);
assert.equal(approvals.length, 0);

readDecision = "ask";
await call("database_query", { connectionId: "ro", sql: "SELECT 1" });
assert.match(approvals.at(-1) ?? "", /Read data from Reports: SELECT 1/u);

readDecision = "deny";
const denied = body(await call("database_query", { connectionId: "shop", sql: "SELECT 1" }));
assert.equal(denied.success, false);
readDecision = "allow";

const readOnly = body(await call("database_query", { connectionId: "ro", sql: "DELETE FROM customers" }));
assert.equal(readOnly.success, false);
assert.match(readOnly.value.error, /read-only/u);

answer = "decline";
const before = ran.length;
const declined = body(await call("database_query", { connectionId: "shop", sql: "UPDATE customers SET a = 1" }));
assert.equal(declined.value.status, "declined");
assert.equal(ran.length, before);
assert.match(approvals.at(-1) ?? "", /Change PRODUCTION data in Shop: UPDATE customers SET a = 1/u);

answer = "accept";
const changed = body(await call("database_query", { connectionId: "shop", sql: "UPDATE customers SET a = 1" }));
assert.equal(changed.success, true);
assert.deepEqual(ran.at(-1), { sql: "UPDATE customers SET a = 1", write: true });

const two = body(await call("database_query", { connectionId: "shop", sql: "SELECT 1; SELECT 2" }));
assert.equal(two.success, false);
const missing = body(await call("database_query", { connectionId: "nope", sql: "SELECT 1" }));
assert.equal(missing.success, false);
const off = body(await call("list_databases", {}, { tools: null }));
assert.equal(off.success, false);

const stored: Pick<AgentSummary, "id" | "toolPolicy">[] = [
  { id: "agent-a" },
  { id: "agent-b", toolPolicy: { role: "chat", overrides: { terminal: "deny" } } },
];
const roles = createAgentToolPolicyAccess(
  () => stored,
  async (input) => {
    const agent = stored.find((entry) => entry.id === input.agentId);
    if (agent && input.toolPolicy) agent.toolPolicy = input.toolPolicy;
  },
);
assert.deepEqual(roles.get("agent-a"), { role: "custom" });
assert.deepEqual(await roles.set("agent-a", "developer"), { role: "developer" });
assert.deepEqual(await roles.set("agent-b", "reviewer"), { role: "reviewer", overrides: { terminal: "deny" } });
assert.throws(() => roles.get("agent-missing"));

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "report.json"), `${JSON.stringify({ ok: true, approvals }, null, 2)}\n`);
process.stdout.write(`agent database tools e2e passed: ${join(OUT, "report.json")}\n`);
