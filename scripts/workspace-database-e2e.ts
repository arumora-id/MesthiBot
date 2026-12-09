import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { AgentSummary, DatabaseConnection, VaultState } from "@mesthibot/contracts/ipc";
import { WorkspaceDatabases } from "../src/backend/workspace-databases";
import { WorkspaceToolDenied } from "../src/main/workspace-changes-access";
import { createWorkspaceDatabaseAccess, DatabaseWriteNeedsConfirm } from "../src/main/workspace-database-access";

const OUT = resolve(import.meta.dirname, "../.mesthibot-build/workspace-database-e2e");
const option = (name: string) => process.argv.find((value) => value.startsWith(`--${name}=`))?.split("=")[1];
const PASSWORD = option("password") ?? "";

const root = await mkdtemp(join(tmpdir(), "mesthibot-db-workspace-"));
const state = await mkdtemp(join(tmpdir(), "mesthibot-db-state-"));
const outside = await mkdtemp(join(tmpdir(), "mesthibot-db-outside-"));
const report: { sqlite?: object; postgres?: object; mysql?: object } = {};
try {
  mkdirSync(join(root, "data"));
  const seed = new DatabaseSync(join(root, "data", "app.db"));
  seed.exec("CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, logo BLOB)");
  seed.exec(
    "INSERT INTO customers (name, city, logo) VALUES ('Toko Sinar', 'Jakarta', x'00ff'), ('CV Maju', NULL, NULL)",
  );
  seed.exec("CREATE VIEW jakarta AS SELECT * FROM customers WHERE city = 'Jakarta'");
  for (let index = 0; index < 1_100; index += 1) seed.exec(`INSERT INTO customers (name) VALUES ('bulk ${index}')`);
  seed.close();
  new DatabaseSync(join(outside, "secret.db")).close();

  const vault: VaultState = {
    status: "ready",
    items: [
      {
        id: "login-db",
        kind: "login",
        website: "db.local",
        username: "postgres",
        notes: "",
        hasPassword: true,
        hasTwoStep: false,
        agents: ["agent-dev", "agent-chat"],
      },
      {
        id: "login-my",
        kind: "login",
        website: "my.local",
        username: "root",
        notes: "",
        hasPassword: true,
        hasTwoStep: false,
        agents: ["agent-dev"],
      },
    ],
  };
  const agents: Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">[] = [
    { id: "agent-dev", workspacePath: root, toolPolicy: { role: "developer" } },
    { id: "agent-chat", workspacePath: root, toolPolicy: { role: "chat" } },
  ];
  const access = createWorkspaceDatabaseAccess(
    new WorkspaceDatabases(join(state, "databases.json")),
    { state: () => vault, reveal: () => PASSWORD },
    () => agents,
  );
  const base: Omit<DatabaseConnection, "id" | "name" | "kind"> = {
    host: "",
    port: null,
    database: "",
    user: "",
    credentialId: null,
    ssl: false,
    path: "",
    readOnly: true,
    production: false,
  };

  const sqlite: DatabaseConnection = { ...base, id: "sq", name: "App", kind: "sqlite", path: "data/app.db" };
  assert.equal((await access.state("agent-dev")).credentials.length, 2);
  await access.save("agent-dev", sqlite);
  const tables = await access.tables("agent-dev", "sq");
  assert.deepEqual(
    tables.map((table) => [table.name, table.kind]),
    [
      ["customers", "table"],
      ["jakarta", "view"],
    ],
  );
  const read = await access.query("agent-dev", "sq", "SELECT id, name, city, logo FROM customers ORDER BY id;", false);
  assert.deepEqual(read.columns, ["id", "name", "city", "logo"]);
  assert.deepEqual(read.rows[0], ["1", "Toko Sinar", "Jakarta", "<2 bytes>"]);
  assert.equal(read.rows[1]?.[2], null);
  assert.equal(read.rows.length, 1_000);
  assert.equal(read.truncated, true);
  await assert.rejects(access.query("agent-dev", "sq", "SELECT 1; DROP TABLE customers", false), /one SQL statement/u);
  await assert.rejects(access.query("agent-dev", "sq", "DELETE FROM customers WHERE id = 2", true), /read-only/u);
  await assert.rejects(
    access.query("agent-dev", "sq", "WITH x AS (SELECT 1) DELETE FROM customers", true),
    /read-only/u,
  );
  await access.save("agent-dev", { ...sqlite, readOnly: false });
  await assert.rejects(
    access.query("agent-dev", "sq", "DELETE FROM customers WHERE id = 2", false),
    DatabaseWriteNeedsConfirm,
  );
  await assert.rejects(
    access.query("agent-chat", "sq", "DELETE FROM customers WHERE id = 2", true),
    /does not exist anymore|role of this agent/u,
  );
  await access.save("agent-chat", { ...sqlite, readOnly: false });
  await assert.rejects(
    access.query("agent-chat", "sq", "DELETE FROM customers WHERE id = 2", true),
    WorkspaceToolDenied,
  );
  const deleted = await access.query("agent-dev", "sq", "DELETE FROM customers WHERE id = 2", true);
  assert.equal(deleted.statement, "write");
  assert.equal(deleted.rowCount, 1);
  await access
    .save("agent-dev", { ...sqlite, id: "out", path: `../${outside.split("/").at(-1)}/secret.db` })
    .catch(() => undefined);
  await access.save("agent-dev", { ...sqlite, id: "missing", path: "data/none.db" });
  await assert.rejects(access.tables("agent-dev", "missing"), /not in the agent's workspace/u);
  report.sqlite = { tables: tables.length, rows: read.rowCount };

  const postgres = option("postgres");
  if (postgres) {
    const [host = "", port = ""] = postgres.split(":");
    const pg: DatabaseConnection = {
      ...base,
      id: "pg",
      name: "Shop PG",
      kind: "postgres",
      host,
      port: Number(port),
      database: "shop",
      credentialId: "login-db",
    };
    await access.save("agent-dev", pg);
    const pgTables = await access.tables("agent-dev", "pg");
    assert.deepEqual(
      pgTables.map((table) => [table.schema, table.name, table.kind]),
      [
        ["public", "big", "view"],
        ["public", "customers", "table"],
      ],
    );
    const pgRead = await access.query("agent-dev", "pg", "SELECT * FROM customers ORDER BY id", false);
    assert.deepEqual(pgRead.rows, [
      ["1", "Toko Sinar", "Jakarta"],
      ["2", "CV Maju", null],
    ]);
    await assert.rejects(access.query("agent-dev", "pg", "SELECT nextval('seq_e2e')", false), /read-only transaction/u);
    await assert.rejects(access.query("agent-dev", "pg", "SELECT pg_sleep(0); UPDATE customers SET city = 'x'", false));
    await access.save("agent-dev", { ...pg, readOnly: false });
    const updated = await access.query("agent-dev", "pg", "UPDATE customers SET city = 'Bandung' WHERE id = 2", true);
    assert.equal(updated.rowCount, 1);
    const after = await access.query("agent-dev", "pg", "SELECT city FROM customers WHERE id = 2", false);
    assert.deepEqual(after.rows, [["Bandung"]]);
    report.postgres = { tables: pgTables.length };
  }

  const mysqlTarget = option("mysql");
  if (mysqlTarget) {
    const [host = "", port = ""] = mysqlTarget.split(":");
    const my: DatabaseConnection = {
      ...base,
      id: "my",
      name: "Shop MySQL",
      kind: "mysql",
      host,
      port: Number(port),
      database: "shop",
      credentialId: "login-my",
    };
    await access.save("agent-dev", my);
    const myTables = await access.tables("agent-dev", "my");
    assert.deepEqual(
      myTables.map((table) => [table.name, table.kind]),
      [["customers", "table"]],
    );
    const myRead = await access.query("agent-dev", "my", "SELECT * FROM customers ORDER BY id", false);
    assert.deepEqual(myRead.rows, [
      ["1", "Toko Sinar", "Jakarta"],
      ["2", "CV Maju", null],
    ]);
    await assert.rejects(
      access.query("agent-dev", "my", "INSERT INTO customers VALUES (3, 'x', 'y')", true),
      /read-only/u,
    );
    await access.save("agent-dev", { ...my, readOnly: false });
    const inserted = await access.query("agent-dev", "my", "INSERT INTO customers VALUES (3, 'Baru', 'Solo')", true);
    assert.equal(inserted.rowCount, 1);
    await assert.rejects(access.tables("agent-chat", "my"), /does not exist anymore/u);
    report.mysql = { tables: myTables.length };
  }

  const failing = createWorkspaceDatabaseAccess(
    new WorkspaceDatabases(join(state, "databases.json")),
    { state: () => vault, reveal: () => "wrong-password-xyz" },
    () => agents,
  );
  if (postgres) {
    const error = await failing.tables("agent-dev", "pg").then(
      () => null,
      (cause: unknown) => cause,
    );
    assert.ok(error instanceof Error);
    assert.doesNotMatch(error.message, /wrong-password-xyz/u);
  }

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify({ ok: true, ...report }, null, 2)}\n`);
  process.stdout.write(`workspace database e2e passed: ${join(OUT, "report.json")}\n`);
} finally {
  await rm(root, { recursive: true, force: true });
  await rm(state, { recursive: true, force: true });
  await rm(outside, { recursive: true, force: true });
}
