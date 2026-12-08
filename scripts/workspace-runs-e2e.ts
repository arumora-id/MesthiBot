import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { type WorkspaceRun, WorkspaceRuns } from "../src/backend/workspace-runs";

const OUT = resolve(import.meta.dirname, "../.mesthibot-build/workspace-runs-e2e");

const root = await mkdtemp(join(tmpdir(), "mesthibot-runs-workspace-"));
const stateRoot = await mkdtemp(join(tmpdir(), "mesthibot-runs-state-"));
const waiting = new Map<string, (run: WorkspaceRun) => void>();
const runs = new WorkspaceRuns({
  stateRoot,
  onChange: (run) => {
    if (run.status !== "running") waiting.get(run.runId)?.(run);
  },
});

function finished(runId: string): Promise<WorkspaceRun> {
  return new Promise((done) => waiting.set(runId, done));
}

try {
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({
      scripts: { hello: "echo hello-out && echo hello-err 1>&2", fail: "exit 3", wait: "sleep 30", "bad name;rm": "x" },
    }),
  );
  writeFileSync(join(root, "Makefile"), ".PHONY: check\ncheck:\n\techo make-ok\nVAR := 1\n");
  mkdirSync(join(root, "src"));

  const scripts = await runCauseEffect(runs.listScripts(root));
  const ids = scripts.map((script) => script.id).sort();
  assert.deepEqual(ids, ["make:check", "npm:fail", "npm:hello", "npm:wait"]);
  assert.equal(scripts.find((script) => script.id === "npm:hello")?.command, "npm run hello");

  const hello = await runCauseEffect(runs.start("agent-a", root, "npm:hello"));
  const helloDone = await finished(hello.runId);
  assert.equal(helloDone.status, "succeeded");
  const helloLog = await runCauseEffect(runs.readLog(hello.runId));
  assert.match(helloLog, /hello-out/);
  assert.match(helloLog, /hello-err/);

  const fail = await runCauseEffect(runs.start("agent-a", root, "npm:fail"));
  const failDone = await finished(fail.runId);
  assert.equal(failDone.status, "failed");
  assert.equal(failDone.exitCode, 3);

  const wait = await runCauseEffect(runs.start("agent-a", root, "npm:wait"));
  const waitDone = finished(wait.runId);
  assert.equal(await runCauseEffect(runs.stop(wait.runId)), true);
  assert.equal((await waitDone).status, "stopped");

  await assert.rejects(runCauseEffect(runs.start("agent-a", root, "npm:bad name;rm")));
  assert.equal(runs.runs("agent-a").length, 3);
  assert.equal(runs.ownsRun("agent-a", hello.runId), true);
  assert.equal(runs.ownsRun("agent-b", hello.runId), false);

  mkdirSync(OUT, { recursive: true });
  writeFileSync(
    join(OUT, "report.json"),
    `${JSON.stringify({ ok: true, scripts: ids, runs: runs.runs("agent-a").map((run) => [run.scriptId, run.status, run.exitCode]) }, null, 2)}\n`,
  );
  process.stdout.write(`workspace runs e2e passed: ${join(OUT, "report.json")}\n`);
} finally {
  runs.stopAll();
  await rm(root, { recursive: true, force: true });
  await rm(stateRoot, { recursive: true, force: true });
}
