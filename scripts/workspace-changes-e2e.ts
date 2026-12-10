import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { WorkspaceChanges } from "../src/backend/workspace-changes";

const OUT = resolve(import.meta.dirname, "../.mesthibot-build/workspace-changes-e2e");

function seed(root: string): void {
  mkdirSync(join(root, "src"), { recursive: true });
  mkdirSync(join(root, "node_modules", "dep"), { recursive: true });
  writeFileSync(join(root, "src", "app.ts"), "export const answer = 41;\n");
  writeFileSync(join(root, "README.md"), "# Demo\n");
  writeFileSync(join(root, "remove-me.txt"), "old\n");
  writeFileSync(join(root, "node_modules", "dep", "index.js"), "module.exports = 1;\n");
}

function agentWork(root: string): void {
  writeFileSync(join(root, "src", "app.ts"), "export const answer = 42;\n");
  writeFileSync(join(root, "src", "new-file.ts"), "export const fresh = true;\n");
  rmSync(join(root, "remove-me.txt"));
  writeFileSync(join(root, "node_modules", "dep", "index.js"), "module.exports = 2;\n");
}

async function checkFolder(kind: "git" | "plain", stateRoot: string) {
  const root = await mkdtemp(join(tmpdir(), `mesthibot-workspace-${kind}-`));
  seed(root);
  if (kind === "git") {
    execFileSync("git", ["init", "--quiet"], { cwd: root });
    execFileSync("git", ["-c", "user.name=E2E", "-c", "user.email=e2e@example.invalid", "add", "-A"], { cwd: root });
    execFileSync(
      "git",
      ["-c", "user.name=E2E", "-c", "user.email=e2e@example.invalid", "commit", "--quiet", "-m", "seed"],
      { cwd: root },
    );
  }
  const changes = new WorkspaceChanges({ stateRoot });
  const agentId = `agent-${kind}`;
  await runCauseEffect(changes.recordTurnStart(agentId, root, "turn-1"));
  agentWork(root);

  const listed = await runCauseEffect(changes.latestChanges(agentId, root));
  assert.ok(listed);
  const byPath = Object.fromEntries(listed.files.map((file) => [file.path, file.status]));
  assert.deepEqual(byPath, { "remove-me.txt": "deleted", "src/app.ts": "modified", "src/new-file.ts": "added" });
  assert.equal(listed.committable, kind === "git");

  const diff = await runCauseEffect(changes.fileDiff(agentId, root, "src/app.ts"));
  assert.match(diff, /-export const answer = 41;/);
  assert.match(diff, /\+export const answer = 42;/);
  await assert.rejects(runCauseEffect(changes.fileDiff(agentId, root, "../outside.txt")));

  const firstTurn = await runCauseEffect(changes.turnChanges(agentId, root, "turn-1"));
  assert.ok(firstTurn);
  const counts = Object.fromEntries(firstTurn.files.map((file) => [file.path, [file.added, file.removed]]));
  assert.deepEqual(counts, { "remove-me.txt": [0, 1], "src/app.ts": [1, 1], "src/new-file.ts": [1, 0] });

  await runCauseEffect(changes.recordTurnStart(agentId, root, "turn-2"));
  writeFileSync(join(root, "README.md"), "# Demo\n\nMore text.\n");
  const turns = await runCauseEffect(changes.turnList(agentId));
  assert.deepEqual(
    turns.map((turn) => turn.turnId),
    ["turn-2", "turn-1"],
  );
  const pastTurn = await runCauseEffect(changes.turnChanges(agentId, root, "turn-1"));
  assert.deepEqual(pastTurn?.files.map((file) => file.path).sort(), ["remove-me.txt", "src/app.ts", "src/new-file.ts"]);
  const secondTurn = await runCauseEffect(changes.turnChanges(agentId, root, "turn-2"));
  assert.deepEqual(secondTurn?.files, [{ path: "README.md", status: "modified", added: 2, removed: 0 }]);
  const pastDiff = await runCauseEffect(changes.turnFileDiff(agentId, root, "turn-1", "src/app.ts"));
  assert.match(pastDiff, /\+export const answer = 42;/);
  assert.equal(await runCauseEffect(changes.turnChanges(agentId, root, "missing")), null);
  writeFileSync(join(root, "README.md"), "# Demo\n");
  await runCauseEffect(changes.recordTurnStart(agentId, root, "turn-1-again"));
  for (let index = 3; index <= 22; index += 1)
    await runCauseEffect(changes.recordTurnStart(agentId, root, `turn-${index}`));
  assert.equal((await runCauseEffect(changes.turnList(agentId))).length, 20);
  writeFileSync(join(root, "src", "app.ts"), "export const answer = 41;\n");
  writeFileSync(join(root, "remove-me.txt"), "old\n");
  rmSync(join(root, "src", "new-file.ts"));
  await runCauseEffect(changes.recordTurnStart(agentId, root, "turn-1"));
  agentWork(root);

  const undone = await runCauseEffect(changes.undoTurn(agentId, root, "turn-1"));
  assert.equal(undone, 3);
  assert.equal(readFileSync(join(root, "src", "app.ts"), "utf8"), "export const answer = 41;\n");
  assert.equal(readFileSync(join(root, "remove-me.txt"), "utf8"), "old\n");
  assert.equal(existsSync(join(root, "src", "new-file.ts")), false);
  assert.equal(readFileSync(join(root, "node_modules", "dep", "index.js"), "utf8"), "module.exports = 2;\n");

  let commit: string | null = null;
  if (kind === "git") {
    writeFileSync(join(root, "src", "app.ts"), "export const answer = 43;\n");
    execFileSync("git", ["config", "user.name", "E2E"], { cwd: root });
    execFileSync("git", ["config", "user.email", "e2e@example.invalid"], { cwd: root });
    commit = await runCauseEffect(changes.commitWorkspace(root, "Set the answer to 43"));
    assert.ok(commit);
    const subject = execFileSync("git", ["log", "-1", "--format=%s"], { cwd: root, encoding: "utf8" }).trim();
    assert.equal(subject, "Set the answer to 43");
    const userIndex = execFileSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" }).trim();
    assert.equal(userIndex, "");
  } else {
    assert.equal(await runCauseEffect(changes.commitWorkspace(root, "Nothing")), null);
  }
  await rm(root, { recursive: true, force: true });
  return { kind, listed: listed.files, counts, turns: turns.length, undone, commit: commit !== null };
}

const stateRoot = await mkdtemp(join(tmpdir(), "mesthibot-workspace-state-"));
try {
  const results = [await checkFolder("git", stateRoot), await checkFolder("plain", stateRoot)];
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify({ ok: true, results }, null, 2)}\n`);
  process.stdout.write(`workspace changes e2e passed: ${join(OUT, "report.json")}\n`);
} finally {
  await rm(stateRoot, { recursive: true, force: true });
}
