import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { AgentSummary, PublishRecord, VaultState } from "@mesthibot/contracts/ipc";
import { publishCloudflarePages } from "../src/backend/cloudflare-pages-publish";
import { WorkspacePublish } from "../src/backend/workspace-publish";
import { WorkspaceToolDenied } from "../src/main/workspace-changes-access";
import { createWorkspacePublishAccess } from "../src/main/workspace-publish-access";

const OUT = resolve(import.meta.dirname, "../.mesthibot-build/workspace-publish-e2e");
const TOKEN = "cf-secret-token-123";
const ACCOUNT = "0123456789abcdef0123456789abcdef";

interface Seen {
  method: string;
  path: string;
  auth: string;
  body: string;
  type: string;
}

const seen: Seen[] = [];
let failDeploy = false;
const readBody = (request: IncomingMessage) =>
  new Promise<string>((done) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => done(Buffer.concat(chunks).toString("utf8")));
  });

const server = createServer(async (request, response) => {
  const body = await readBody(request);
  const path = request.url ?? "";
  seen.push({
    method: request.method ?? "",
    path,
    auth: String(request.headers.authorization),
    body,
    type: String(request.headers["content-type"]),
  });
  const reply = (result: unknown, status = 200) => {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(status === 200 ? { success: true, errors: [], result } : result));
  };
  if (path.endsWith("/upload-token")) return reply({ jwt: "upload-jwt" });
  if (path === "/pages/assets/check-missing") {
    const hashes: string[] = JSON.parse(body).hashes;
    return reply(hashes.slice(1));
  }
  if (path === "/pages/assets/upload" || path === "/pages/assets/upsert-hashes") return reply(null);
  if (path.endsWith("/deployments")) {
    if (failDeploy)
      return reply({ success: false, errors: [{ code: 8000000, message: `Project not found ${TOKEN}` }] }, 400);
    return reply({ url: "https://abc123.demo-site.pages.dev" });
  }
  reply({ success: false, errors: [{ message: "unknown route" }] }, 404);
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const address = server.address();
const api = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;

const root = await mkdtemp(join(tmpdir(), "mesthibot-publish-workspace-"));
const state = await mkdtemp(join(tmpdir(), "mesthibot-publish-state-"));
try {
  mkdirSync(join(root, "dist", "assets"), { recursive: true });
  mkdirSync(join(root, "dist", "node_modules", "skip"), { recursive: true });
  writeFileSync(join(root, "dist", "index.html"), "<h1>Hello</h1>\n");
  writeFileSync(join(root, "dist", "assets", "app.js"), "console.log('hi');\n");
  writeFileSync(join(root, "dist", "assets", "copy.js"), "console.log('hi');\n");
  writeFileSync(join(root, "dist", "_headers"), "/*\n  X-Frame-Options: DENY\n");
  writeFileSync(join(root, "dist", "node_modules", "skip", "x.js"), "skip\n");

  const changes: string[] = [];
  const waiting: ((agentId: string) => void)[] = [];
  const publisher = new WorkspacePublish({
    file: join(state, "publish.json"),
    publisher: (input) => publishCloudflarePages({ ...input, api }),
    onChange: (agentId) => {
      changes.push(agentId);
      for (const done of waiting.splice(0)) done(agentId);
    },
  });
  const vault: VaultState = {
    status: "ready",
    items: [
      {
        id: "key-cf",
        kind: "apiKey",
        name: "Cloudflare",
        notes: "",
        hasKey: true,
        agents: ["agent-dev"],
      },
      { id: "key-other", kind: "apiKey", name: "Other", notes: "", hasKey: true, agents: ["agent-x"] },
    ],
  };
  const agents: Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">[] = [
    { id: "agent-dev", workspacePath: root, toolPolicy: { role: "developer" } },
    { id: "agent-chat", workspacePath: root, toolPolicy: { role: "chat" } },
  ];
  const access = createWorkspacePublishAccess(
    publisher,
    { state: () => vault, reveal: ({ id }) => (id === "key-cf" ? TOKEN : "wrong") },
    () => agents,
  );
  const finished = async (agentId: string): Promise<PublishRecord> => {
    for (;;) {
      const latest = (await access.state(agentId)).history[0];
      if (latest && latest.status !== "running") return latest;
      await new Promise((done) => waiting.push(done));
    }
  };

  const initial = await access.state("agent-dev");
  assert.equal(initial.target, null);
  assert.deepEqual(initial.keys, [{ id: "key-cf", name: "Cloudflare" }]);
  const target = {
    kind: "cloudflare-pages" as const,
    accountId: ACCOUNT,
    project: "demo-site",
    branch: "main",
    directory: "dist",
    keyId: "key-cf",
  };
  await assert.rejects(access.setTarget("agent-dev", { ...target, keyId: "key-other" }));
  await assert.rejects(access.setTarget("agent-chat", target), WorkspaceToolDenied);
  await assert.rejects(access.publish("agent-chat"), WorkspaceToolDenied);
  assert.deepEqual((await access.setTarget("agent-dev", target)).target, target);

  const started = await access.publish("agent-dev");
  assert.equal(started.status, "running");
  const done = await finished("agent-dev");
  assert.equal(done.status, "succeeded");
  assert.equal(done.url, "https://abc123.demo-site.pages.dev");
  assert.equal(done.files, 3);

  const token = seen.find((entry) => entry.path.endsWith("/upload-token"));
  assert.equal(token?.auth, `Bearer ${TOKEN}`);
  assert.equal(token?.path, `/accounts/${ACCOUNT}/pages/projects/demo-site/upload-token`);
  const check = seen.find((entry) => entry.path === "/pages/assets/check-missing");
  assert.equal(check?.auth, "Bearer upload-jwt");
  const hashes: string[] = JSON.parse(check?.body ?? "{}").hashes;
  assert.equal(hashes.length, 2);
  assert.ok(hashes.every((hash) => /^[0-9a-f]{32}$/u.test(hash)));
  const uploads = seen.filter((entry) => entry.path === "/pages/assets/upload");
  const uploaded: { key: string; base64: boolean; metadata: { contentType: string } }[] = uploads.flatMap((entry) =>
    JSON.parse(entry.body),
  );
  assert.deepEqual(
    uploaded.map((file) => file.key),
    hashes.slice(1),
  );
  assert.ok(uploaded.every((file) => file.base64));
  const deploy = seen.find((entry) => entry.path.endsWith("/deployments"));
  assert.equal(deploy?.auth, `Bearer ${TOKEN}`);
  assert.match(deploy?.type ?? "", /multipart\/form-data/u);
  assert.match(deploy?.body ?? "", /"\/index\.html":"[0-9a-f]{32}"/u);
  assert.match(deploy?.body ?? "", /"\/assets\/app\.js":"[0-9a-f]{32}"/u);
  assert.match(deploy?.body ?? "", /name="_headers"/u);
  assert.doesNotMatch(deploy?.body ?? "", /node_modules/u);
  assert.doesNotMatch(deploy?.body ?? "", /"\/_headers"/u);

  failDeploy = true;
  await access.publish("agent-dev");
  const failed = await finished("agent-dev");
  assert.equal(failed.status, "failed");
  assert.match(failed.error ?? "", /Project not found/u);
  assert.doesNotMatch(failed.error ?? "", new RegExp(TOKEN, "u"));

  await publisher.setTarget("agent-dev", { ...target, directory: "missing" });
  await assert.rejects(access.publish("agent-dev"), /not in the agent's workspace/u);

  const reloaded = new WorkspacePublish({ file: join(state, "publish.json") });
  assert.equal((await reloaded.history("agent-dev")).length, 2);
  assert.equal((await reloaded.target("agent-dev"))?.directory, "missing");

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify({ ok: true, hashes, url: done.url }, null, 2)}\n`);
  process.stdout.write(`workspace publish e2e passed: ${join(OUT, "report.json")}\n`);
} finally {
  server.close();
  await rm(root, { recursive: true, force: true });
  await rm(state, { recursive: true, force: true });
}
