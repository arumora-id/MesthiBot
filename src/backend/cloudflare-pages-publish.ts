import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";
import { attachmentMimeTypeForName } from "@mesthibot/contracts/attachment-files";
import { isDynamicRecord, isString } from "@mesthibot/contracts/runtime-values";
import { blake3 } from "@noble/hashes/blake3.js";
import { bytesToHex } from "@noble/hashes/utils.js";

const API = "https://api.cloudflare.com/client/v4";
const MAX_FILES = 20_000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const BUCKET_BYTES = 40 * 1024 * 1024;
const BUCKET_FILES = 2_000;
const SKIPPED = new Set([".git", "node_modules", ".DS_Store", ".wrangler", "functions"]);
const SPECIAL = new Set(["_headers", "_redirects", "_routes.json", "_worker.js"]);

const WEB_TYPES: Readonly<Record<string, string>> = {
  html: "text/html",
  htm: "text/html",
  css: "text/css",
  js: "application/javascript",
  mjs: "application/javascript",
  json: "application/json",
  map: "application/json",
  txt: "text/plain",
  xml: "application/xml",
  wasm: "application/wasm",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  ico: "image/x-icon",
  webmanifest: "application/manifest+json",
};

function contentType(name: string): string {
  return (
    WEB_TYPES[extname(name).slice(1).toLowerCase()] ?? (attachmentMimeTypeForName(name) || "application/octet-stream")
  );
}

export interface CloudflarePagesInput {
  accountId: string;
  project: string;
  branch: string;
  directory: string;
  token: string;
  fetch?: typeof fetch;
  api?: string;
}

export interface CloudflarePagesResult {
  url: string | null;
  files: number;
  uploaded: number;
}

interface PageFile {
  name: string;
  path: string;
  hash: string;
  contentType: string;
}

export class CloudflarePagesError extends Error {}

function fail(message: string): never {
  throw new CloudflarePagesError(message);
}

async function collect(root: string): Promise<{ files: PageFile[]; special: Map<string, string> }> {
  const files: PageFile[] = [];
  const special = new Map<string, string>();
  const walk = async (folder: string): Promise<void> => {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      if (SKIPPED.has(entry.name) || entry.isSymbolicLink()) continue;
      const path = join(folder, entry.name);
      if (entry.isDirectory()) {
        await walk(path);
        continue;
      }
      if (!entry.isFile()) continue;
      const name = relative(root, path).split(sep).join("/");
      if (SPECIAL.has(name)) {
        if (name !== "_worker.js") special.set(name, path);
        continue;
      }
      const info = await stat(path);
      if (info.size > MAX_FILE_BYTES) fail(`${name} is larger than 25 MiB.`);
      if (files.length >= MAX_FILES) fail("The folder has more than 20,000 files.");
      const content = await readFile(path);
      const hash = bytesToHex(
        blake3(new TextEncoder().encode(content.toString("base64") + extname(name).slice(1))),
      ).slice(0, 32);
      files.push({ name, path, hash, contentType: contentType(name) });
    }
  };
  await walk(root);
  return { files, special };
}

async function api<T>(
  input: CloudflarePagesInput,
  path: string,
  token: string,
  init: RequestInit,
  read: (result: unknown) => T,
): Promise<T> {
  const response = await (input.fetch ?? fetch)(`${input.api ?? API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
  });
  const body = await response.json().then(
    (value: unknown) => value,
    () => null,
  );
  if (!response.ok || !isDynamicRecord(body) || body.success === false) {
    const errors = isDynamicRecord(body) && Array.isArray(body.errors) ? body.errors : [];
    const first = errors.find(isDynamicRecord);
    fail(
      first && isString(first.message)
        ? `Cloudflare: ${first.message}`
        : `Cloudflare answered with status ${response.status}.`,
    );
  }
  return read(body.result);
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isString) : [];
}

export async function publishCloudflarePages(input: CloudflarePagesInput): Promise<CloudflarePagesResult> {
  const { files, special } = await collect(input.directory);
  if (files.length === 0) fail("The folder has no files to publish.");
  const project = `/accounts/${encodeURIComponent(input.accountId)}/pages/projects/${encodeURIComponent(input.project)}`;
  const jwt = await api(input, `${project}/upload-token`, input.token, { method: "GET" }, (result) =>
    isDynamicRecord(result) && isString(result.jwt) ? result.jwt : fail("Cloudflare sent no upload token."),
  );
  const json = { "Content-Type": "application/json" };
  const hashes = [...new Set(files.map((file) => file.hash))];
  const missing = new Set(
    await api(
      input,
      "/pages/assets/check-missing",
      jwt,
      { method: "POST", headers: json, body: JSON.stringify({ hashes }) },
      stringList,
    ),
  );
  const pending = files.filter(
    (file, index) => missing.has(file.hash) && files.findIndex((other) => other.hash === file.hash) === index,
  );
  let bucket: { key: string; value: string; metadata: { contentType: string }; base64: true }[] = [];
  let bucketBytes = 0;
  const flush = async () => {
    if (bucket.length === 0) return;
    await api(
      input,
      "/pages/assets/upload",
      jwt,
      { method: "POST", headers: json, body: JSON.stringify(bucket) },
      () => null,
    );
    bucket = [];
    bucketBytes = 0;
  };
  for (const file of pending) {
    const value = (await readFile(file.path)).toString("base64");
    if (bucket.length >= BUCKET_FILES || bucketBytes + value.length > BUCKET_BYTES) await flush();
    bucket.push({ key: file.hash, value, metadata: { contentType: file.contentType }, base64: true });
    bucketBytes += value.length;
  }
  await flush();
  await api(
    input,
    "/pages/assets/upsert-hashes",
    jwt,
    { method: "POST", headers: json, body: JSON.stringify({ hashes }) },
    () => null,
  );
  const form = new FormData();
  form.set("manifest", JSON.stringify(Object.fromEntries(files.map((file) => [`/${file.name}`, file.hash]))));
  form.set("branch", input.branch);
  for (const [name, path] of special) form.set(name, new Blob([await readFile(path)]), name);
  const url = await api(input, `${project}/deployments`, input.token, { method: "POST", body: form }, (result) =>
    isDynamicRecord(result) && isString(result.url) ? result.url : null,
  );
  return { url, files: files.length, uploaded: pending.length };
}
