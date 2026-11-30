// End-to-end tests for the CMS API using the local storage backend in a temp copy of the repo.
// Run: npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, existsSync, mkdirSync, symlinkSync } from "node:fs";
import { createHmac } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";

const repo = process.cwd();
const tmp = mkdtempSync(path.join(tmpdir(), "porto-api-"));
cpSync(path.join(repo, "data"), path.join(tmp, "data"), { recursive: true });
mkdirSync(path.join(tmp, "public/uploads/projects"), { recursive: true });
cpSync(path.join(repo, "api"), path.join(tmp, "api"), { recursive: true });
cpSync(path.join(repo, "shared"), path.join(tmp, "shared"), { recursive: true });
symlinkSync(path.join(repo, "node_modules"), path.join(tmp, "node_modules"), "dir");
cpSync(path.join(repo, "package.json"), path.join(tmp, "package.json"));

const SECRET = "test-secret-".padEnd(48, "x");
Object.assign(process.env, {
  CONTENT_BACKEND: "local",
  BASE_URL: "http://localhost:3001",
  SESSION_SECRET: SECRET,
  ADMIN_USERNAME: "admin",
});
delete process.env.VERCEL;

let server, base;
const ORIGIN = "http://localhost:3001";

before(async () => {
  process.chdir(tmp);
  const { hashPassword } = await import(path.join(tmp, "api/_lib/password.js"));
  process.env.ADMIN_PASSWORD_HASH = await hashPassword("correct horse battery");
  const { startApiServer } = await import(path.join(repo, "scripts/api-server.mjs"));
  server = await startApiServer(0);
  base = `http://localhost:${server.address().port}`;
});
after(() => server?.close());

async function call(p, { method = "GET", body, cookie, csrf, origin = ORIGIN, ip = "10.0.0.1", raw } = {}) {
  const headers = { "x-real-ip": ip };
  if (origin) headers.origin = origin;
  if (cookie) headers.cookie = cookie;
  if (csrf) headers["x-csrf-token"] = csrf;
  if (body !== undefined) headers["content-type"] = "application/json";
  const r = await fetch(base + p, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, redirect: "manual" });
  const text = raw ? null : await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not json */
  }
  return { status: r.status, json, headers: r.headers, res: r };
}

async function login(ip = "10.0.0.50") {
  const r = await call("/api/auth/login", { method: "POST", body: { username: "admin", password: "correct horse battery" }, ip });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const setCookie = r.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  return { cookie: setCookie.split(";")[0], csrf: r.json.csrf };
}

test("anonymous session reports available sign-in methods", async () => {
  const r = await call("/api/auth/session");
  assert.equal(r.json.authenticated, false);
  assert.equal(r.json.methods.password, true);
  assert.equal(r.json.methods.github, false);
});

test("login rejects foreign origins", async () => {
  const r = await call("/api/auth/login", { method: "POST", origin: "https://evil.example", body: { username: "admin", password: "x" } });
  assert.equal(r.status, 403);
});

test("wrong password → 401, then rate limited after 5 attempts", async () => {
  for (let i = 0; i < 5; i++) {
    const r = await call("/api/auth/login", { method: "POST", ip: "10.9.9.9", body: { username: "admin", password: "wrong" } });
    assert.equal(r.status, 401);
    assert.equal(r.json.error, "Wrong username or password.");
  }
  const r = await call("/api/auth/login", { method: "POST", ip: "10.9.9.9", body: { username: "admin", password: "correct horse battery" } });
  assert.equal(r.status, 429);
  assert.ok(r.headers.get("retry-after"));
});

test("wrong username gives the same answer as wrong password", async () => {
  const r = await call("/api/auth/login", { method: "POST", ip: "10.1.1.1", body: { username: "root", password: "correct horse battery" } });
  assert.equal(r.status, 401);
  assert.equal(r.json.error, "Wrong username or password.");
});

test("content endpoints require a session", async () => {
  assert.equal((await call("/api/content?file=all")).status, 401);
  assert.equal((await call("/api/media?list=1")).status, 401);
  assert.equal((await call("/api/overview")).status, 401);
  assert.equal((await call("/api/upload", { method: "POST", body: {} })).status, 401);
});

test("tampered or expired session cookies are rejected", async () => {
  const { cookie } = await login("10.0.0.60");
  const [name, value] = cookie.split("=");
  const [body] = decodeURIComponent(value).split(".");
  const forged = JSON.parse(Buffer.from(body, "base64url").toString());
  forged.u = "attacker";
  const forgedBody = Buffer.from(JSON.stringify(forged)).toString("base64url");
  const badMac = `${name}=${forgedBody}.${decodeURIComponent(value).split(".")[1]}`;
  assert.equal((await call("/api/content?file=profile", { cookie: badMac })).status, 401);

  const expired = Buffer.from(JSON.stringify({ ...forged, u: "admin", exp: Math.floor(Date.now() / 1000) - 5 })).toString("base64url");
  const mac = createHmac("sha256", SECRET).update(expired).digest("base64url");
  assert.equal((await call("/api/content?file=profile", { cookie: `${name}=${expired}.${mac}` })).status, 401);
});

test("read all content files", async () => {
  const { cookie } = await login();
  const r = await call("/api/content?file=all", { cookie });
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.json.files).sort(), ["certifications", "clients", "education", "experience", "profile", "projects", "settings", "skills"]);
  assert.ok(r.json.files.projects.sha);
});

test("unknown content file is refused (no arbitrary reads)", async () => {
  const { cookie } = await login();
  assert.equal((await call("/api/content?file=../../etc/passwd", { cookie })).status, 400);
  assert.equal((await call("/api/content?file=package", { cookie })).status, 400);
});

test("saving requires the CSRF token and same origin", async () => {
  const { cookie, csrf } = await login();
  const { json } = await call("/api/content?file=profile", { cookie });
  const noToken = await call("/api/content", { method: "PUT", cookie, body: { file: "profile", data: json.data, sha: json.sha } });
  assert.equal(noToken.status, 403);
  const badOrigin = await call("/api/content", { method: "PUT", cookie, csrf, origin: "https://evil.example", body: { file: "profile", data: json.data, sha: json.sha } });
  assert.equal(badOrigin.status, 403);
});

test("invalid content (javascript: link, bad image path) is rejected with field errors", async () => {
  const { cookie, csrf } = await login();
  const { json } = await call("/api/content?file=projects", { cookie });
  const data = structuredClone(json.data);
  data.items[0].projectUrl = "javascript:alert(1)";
  data.items[0].thumbnail = "/../../etc/passwd";
  const r = await call("/api/content", { method: "PUT", cookie, csrf, body: { file: "projects", data, sha: json.sha } });
  assert.equal(r.status, 422);
  const paths = r.json.issues.map((i) => i.path);
  assert.ok(paths.includes("items.0.projectUrl"));
  assert.ok(paths.includes("items.0.thumbnail"));
});

test("save, then a stale save is reported as a conflict", async () => {
  const { cookie, csrf } = await login();
  const { json } = await call("/api/content?file=profile", { cookie });
  const data = { ...json.data, headline: json.data.headline + " (edited)" };
  const ok = await call("/api/content", { method: "PUT", cookie, csrf, body: { file: "profile", data, sha: json.sha } });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.notEqual(ok.json.sha, json.sha);
  const onDisk = JSON.parse(readFileSync(path.join(tmp, "data/profile.json"), "utf8"));
  assert.ok(onDisk.headline.endsWith("(edited)"));

  const stale = await call("/api/content", { method: "PUT", cookie, csrf, body: { file: "profile", data: json.data, sha: json.sha } });
  assert.equal(stale.status, 409);
  assert.equal(stale.json.code, "conflict");
  assert.equal(stale.json.current.sha, ok.json.sha);
});

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

test("uploads: real image accepted, disguised or disallowed files refused", async () => {
  const { cookie, csrf } = await login();
  const ok = await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "projects", filename: "My Lab Diagram.PNG", data: PNG.toString("base64") } });
  assert.equal(ok.status, 201, JSON.stringify(ok.json));
  assert.match(ok.json.path, /^\/uploads\/projects\/my-lab-diagram-[0-9a-f]{6}\.png$/);
  assert.ok(existsSync(path.join(tmp, "public", ok.json.path)));

  const svg = Buffer.from('<svg onload="alert(1)"></svg>').toString("base64");
  assert.equal((await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "projects", filename: "x.svg", data: svg } })).status, 415);
  assert.equal((await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "projects", filename: "x.png", data: svg } })).status, 415);
  assert.equal((await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "cv", filename: "cv.png", data: PNG.toString("base64") } })).status, 415);
  assert.equal((await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "../../api", filename: "x.png", data: PNG.toString("base64") } })).status, 400);
  const pdf = Buffer.from("%PDF-1.4\n%test\n").toString("base64");
  assert.equal((await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "cv", filename: "CV 2026.pdf", data: pdf } })).status, 201);
});

test("media: preview, traversal blocked, delete", async () => {
  const { cookie, csrf } = await login();
  const up = await call("/api/upload", { method: "POST", cookie, csrf, body: { kind: "projects", filename: "del.png", data: PNG.toString("base64") } });
  const get = await call(`/api/media?path=${encodeURIComponent(up.json.path)}`, { cookie, raw: true });
  assert.equal(get.status, 200);
  assert.equal(get.headers.get("content-type"), "image/png");

  assert.equal((await call(`/api/media?path=${encodeURIComponent("/uploads/projects/../../../data/profile.json")}`, { cookie })).status, 400);
  assert.equal((await call(`/api/media?path=${encodeURIComponent("/data/profile.json")}`, { cookie })).status, 400);

  const list = await call("/api/media?list=1", { cookie });
  assert.ok(list.json.files.some((f) => f.path === up.json.path));

  const del = await call("/api/media", { method: "DELETE", cookie, csrf, body: { path: up.json.path } });
  assert.equal(del.json.deleted, true);
  assert.ok(!existsSync(path.join(tmp, "public", up.json.path)));
});

test("logout clears the cookie", async () => {
  const r = await call("/api/auth/logout", { method: "POST" });
  assert.equal(r.status, 200);
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
});

test("wrong methods and private helper modules are not exposed", async () => {
  assert.equal((await call("/api/content", { method: "DELETE" })).status, 405);
  assert.equal((await call("/api/_lib/env")).status, 404);
});
