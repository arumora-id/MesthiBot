import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { AgentSummary, WorkspaceRun } from "@mesthibot/contracts/ipc";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { WorkspaceRuns } from "../src/backend/workspace-runs";
import { WorkspaceToolDenied } from "../src/main/workspace-changes-access";
import { createWorkspaceRunsAccess } from "../src/main/workspace-runs-access";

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

  const agents: Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">[] = [
    { id: "agent-a", workspacePath: root, toolPolicy: { role: "developer" } },
    { id: "agent-b", workspacePath: root, toolPolicy: { role: "chat" } },
    { id: "agent-d", workspacePath: root, toolPolicy: { role: "custom", overrides: { terminal: "deny" } } },
  ];
  const access = createWorkspaceRunsAccess(runs, () => agents);
  const state = await access.state("agent-a");
  assert.equal(state.scripts.length, 4);
  assert.equal(state.runs.length, 3);
  assert.match(await access.log("agent-a", hello.runId), /hello-out/);
  await assert.rejects(access.log("agent-b", hello.runId));
  await assert.rejects(access.stop("agent-b", hello.runId));
  await assert.rejects(access.start("agent-d", "npm:hello"), WorkspaceToolDenied);
  await assert.rejects(access.state("agent-d"), WorkspaceToolDenied);
  await assert.rejects(access.state("agent-missing"));
  const viaAccess = await access.start("agent-b", "make:check");
  assert.equal((await finished(viaAccess.runId)).status, "succeeded");
  assert.match(await access.log("agent-b", viaAccess.runId), /make-ok/);

  const listen = (server: Server) =>
    new Promise<number>((done) =>
      server.listen(0, "127.0.0.1", () => {
        const address = server.address();
        done(typeof address === "object" && address ? address.port : 0);
      }),
    );
  const outsider = createServer((_request, response) => response.end("outsider"));
  const outsiderPort = await listen(outsider);
  const probe = createServer();
  const servePort = await listen(probe);
  await new Promise((done) => probe.close(done));
  writeFileSync(
    join(root, "server.js"),
    `require("node:http").createServer((q, s) => s.end("preview")).listen(${servePort}, "127.0.0.1", () => console.log("ready on http://localhost:${servePort}/"));\n`,
  );
  writeFileSync(join(root, "package.json"), JSON.stringify({ scripts: { serve: "node server.js" } }));
  const serve = await access.start("agent-a", "npm:serve");
  const serveDone = finished(serve.runId);
  let detected: number[] = [];
  for (let attempt = 0; attempt < 40 && !detected.includes(servePort); attempt += 1) {
    await new Promise((done) => setTimeout(done, 500));
    detected = (await access.state("agent-a")).runs.find((run) => run.runId === serve.runId)?.ports ?? [];
  }
  assert.deepEqual(detected, [servePort]);
  assert.equal(detected.includes(outsiderPort), false);
  assert.equal(await access.stop("agent-a", serve.runId), true);
  assert.equal((await serveDone).status, "stopped");
  assert.deepEqual((await access.state("agent-a")).runs.find((run) => run.runId === serve.runId)?.ports, []);
  outsider.close();

  mkdirSync(OUT, { recursive: true });
  writeFileSync(
    join(OUT, "report.json"),
    `${JSON.stringify({ ok: true, scripts: ids, preview: { servePort }, runs: runs.runs("agent-a").map((run) => [run.scriptId, run.status, run.exitCode]) }, null, 2)}\n`,
  );
  process.stdout.write(`workspace runs e2e passed: ${join(OUT, "report.json")}\n`);
} finally {
  runs.stopAll();
  await rm(root, { recursive: true, force: true });
  await rm(stateRoot, { recursive: true, force: true });
}
