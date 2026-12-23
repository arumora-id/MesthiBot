const PREFIX = "public/";
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;
const CERTS_TTL_MS = 10 * 60 * 1000;
const TEAM_DOMAIN = /^[a-z0-9-]+\.cloudflareaccess\.com$/;
const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "private, no-store",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};
let cachedCerts = { domain: "", at: 0, keys: [] };

function decodePart(part) {
  const text = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

function decodeJson(part) {
  return JSON.parse(new TextDecoder().decode(decodePart(part)));
}

async function accessKeys(domain, kid) {
  const fresh = cachedCerts.domain === domain && Date.now() - cachedCerts.at < CERTS_TTL_MS;
  if (fresh && cachedCerts.keys.some((key) => key.kid === kid)) return cachedCerts.keys;
  const response = await fetch(`https://${domain}/cdn-cgi/access/certs`);
  if (!response.ok) return [];
  const body = await response.json();
  cachedCerts = { domain, at: Date.now(), keys: Array.isArray(body.keys) ? body.keys : [] };
  return cachedCerts.keys;
}

export async function verifiedEmail(request, env) {
  const domain = env.ACCESS_TEAM_DOMAIN;
  const audience = env.ACCESS_AUD;
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!domain || !TEAM_DOMAIN.test(domain) || !audience || !token) return null;
  try {
    const [head, payload, signature, ...rest] = token.split(".");
    if (!head || !payload || !signature || rest.length > 0) return null;
    const header = decodeJson(head);
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
    const jwk = (await accessKeys(domain, header.kid)).find((key) => key.kid === header.kid);
    if (!jwk) return null;
    const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, algorithm, false, [
      "verify",
    ]);
    const signed = new TextEncoder().encode(`${head}.${payload}`);
    if (!(await crypto.subtle.verify(algorithm, key, decodePart(signature), signed))) return null;
    const claims = decodeJson(payload);
    const now = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== `https://${domain}` || !audiences.includes(audience)) return null;
    if (typeof claims.exp !== "number" || claims.exp <= now) return null;
    if (typeof claims.nbf === "number" && claims.nbf > now + 60) return null;
    return typeof claims.email === "string" && claims.email !== "" ? claims.email : null;
  } catch {
    return null;
  }
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

async function listPage(env, email) {
  const listed = await env.FILES.list({ prefix: PREFIX, limit: 200 });
  const rows = listed.objects
    .map((object) => ({ name: object.key.slice(PREFIX.length), size: object.size }))
    .filter((file) => FILE_NAME.test(file.name))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(
      (file) =>
        `<li><a href="/f/${encodeURIComponent(file.name)}">${escapeHtml(file.name)}</a> <span>${(file.size / 1048576).toFixed(1)} MB</span></li>`,
    )
    .join("");
  const style =
    "body{font:16px/1.6 system-ui,sans-serif;max-width:44rem;margin:3rem auto;padding:0 16px;background:#1a1a1a;color:#f4f4f4}a{color:#ff9a3d;overflow-wrap:anywhere}li{margin:.5rem 0}span,p{color:#b4b4b4}";
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unduh MesthiBot</title><style>${style}</style></head><body><h1>Unduh MesthiBot</h1><p>Masuk sebagai ${escapeHtml(email)}. Cocokkan checksum sebelum memasang.</p><ul>${rows || "<li>Belum ada file.</li>"}</ul><p>MesthiBot adalah versi modifikasi dari OpenBot (PolyForm Noncommercial 1.0.0, hanya nonkomersial). Lihat LICENSE dan NOTICE.</p></body></html>`;
}

const LATEST = {
  windows: { ext: ".exe" },
  macos: { ext: ".dmg", arch: "arm64" },
  linux: { ext: ".appimage", arch: "x64" },
  android: { ext: ".apk" },
};

function isArm(name) {
  return /(arm64|aarch64)/i.test(name);
}

async function latestFile(env, platform, arch) {
  const rule = LATEST[platform];
  if (!rule) return null;
  const wantArm = rule.arch ? (arch === "arm64" || arch === "x64" ? arch : rule.arch) === "arm64" : null;
  const listed = await env.FILES.list({ prefix: PREFIX, limit: 200 });
  const candidates = listed.objects
    .map((object) => ({ name: object.key.slice(PREFIX.length), uploaded: object.uploaded }))
    .filter((file) => FILE_NAME.test(file.name) && file.name.toLowerCase().endsWith(rule.ext))
    .filter((file) => wantArm === null || isArm(file.name) === wantArm)
    .sort((a, b) => new Date(b.uploaded) - new Date(a.uploaded));
  return candidates[0]?.name ?? null;
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response("Method not allowed", { status: 405 });
    const email = await verifiedEmail(request, env);
    if (!email) return new Response("Forbidden", { status: 403, headers: { "cache-control": "no-store" } });
    const path = new URL(request.url).pathname;
    if (path === "/")
      return new Response(request.method === "HEAD" ? null : await listPage(env, email), { headers: PAGE_HEADERS });
    const latest = /^\/latest\/([a-z]+)$/.exec(path);
    if (latest) {
      const name = await latestFile(env, latest[1], new URL(request.url).searchParams.get("arch"));
      if (!name) return new Response(null, { status: 302, headers: { location: "/", "cache-control": "no-store" } });
      return new Response(null, {
        status: 302,
        headers: { location: `/f/${encodeURIComponent(name)}`, "cache-control": "no-store" },
      });
    }
    const match = /^\/f\/([^/]+)$/.exec(path);
    if (!match || !FILE_NAME.test(match[1])) return new Response("Not found", { status: 404 });
    const object = await env.FILES.get(PREFIX + match[1]);
    if (!object) return new Response("Not found", { status: 404 });
    console.log(JSON.stringify({ event: "download", method: request.method, file: match[1] }));
    const headers = {
      "content-type": "application/octet-stream",
      "content-length": String(object.size),
      "content-disposition": `attachment; filename="${match[1]}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    };
    return new Response(request.method === "HEAD" ? null : object.body, { headers });
  },
};
