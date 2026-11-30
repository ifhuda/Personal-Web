// Tests the GitHub storage adapter against an in-memory fake of the GitHub REST API.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

Object.assign(process.env, {
  CONTENT_BACKEND: "github",
  GITHUB_TOKEN: "test-token",
  GITHUB_OWNER: "ifhuda",
  GITHUB_REPO: "Personal-Web",
  GITHUB_BRANCH: "main",
});

const files = new Map(); // path → Buffer
const calls = [];
const sha = (b) => createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex");
let commitN = 0;

function fakeGitHub(url, init = {}) {
  const u = new URL(url);
  const method = init.method || "GET";
  calls.push({ method, path: u.pathname, auth: init.headers?.Authorization, accept: init.headers?.Accept });
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const m = u.pathname.match(/^\/repos\/ifhuda\/Personal-Web\/contents\/(.+)$/);
  if (m) {
    const p = decodeURIComponent(m[1]);
    const cur = files.get(p);
    if (method === "GET") {
      if (u.searchParams.get("ref") !== "main") return json(400, {});
      if (!cur) return json(404, { message: "Not Found" });
      if (init.headers.Accept === "application/vnd.github.raw+json") return new Response(cur);
      const big = cur.length > 1024 * 1024; // GitHub omits content for files over 1 MB
      return json(200, { type: "file", sha: sha(cur), encoding: big ? "none" : "base64", content: big ? "" : cur.toString("base64") });
    }
    const body = JSON.parse(init.body);
    assert.equal(body.branch, "main");
    if (method === "PUT") {
      if (cur && body.sha !== sha(cur)) return json(409, { message: `${p} does not match ${body.sha}` });
      if (cur && !body.sha) return json(422, { message: "sha wasn't supplied" });
      const buf = Buffer.from(body.content, "base64");
      files.set(p, buf);
      commitN++;
      return json(cur ? 200 : 201, { content: { sha: sha(buf) }, commit: { sha: `c${commitN}`, html_url: `https://github.com/c${commitN}`, message: body.message } });
    }
    if (method === "DELETE") {
      if (!cur) return json(404, {});
      if (body.sha !== sha(cur)) return json(409, {});
      files.delete(p);
      return json(200, {});
    }
  }
  if (u.pathname === "/repos/ifhuda/Personal-Web/git/trees/main") {
    return json(200, { tree: [...files].map(([path, b]) => ({ path, type: "blob", size: b.length })) });
  }
  if (u.pathname === "/repos/ifhuda/Personal-Web/commits") {
    return json(200, [{ sha: "c9", html_url: "https://github.com/c9", commit: { message: "content(profile): update\n\nbody", committer: { date: "2026-11-30T00:00:00Z" } } }]);
  }
  if (u.pathname === "/repos/ifhuda/Personal-Web/commits/main/status") {
    return json(200, { state: "pending", sha: "c9", statuses: [{ context: "Vercel", state: "success", target_url: "https://vercel.com/x" }] });
  }
  return json(404, { message: "unhandled " + u.pathname });
}

let storage;
before(async () => {
  globalThis.fetch = async (url, init) => fakeGitHub(url, init);
  ({ storage } = await import("../api/_lib/storage.js"));
  files.set("data/profile.json", Buffer.from('{"name":"A"}\n'));
});

test("reads a content file with its sha, using the token and the configured branch", async () => {
  const f = await storage.get("data/profile.json");
  assert.equal(f.content.toString(), '{"name":"A"}\n');
  assert.equal(f.sha, sha(Buffer.from('{"name":"A"}\n')));
  assert.equal(calls.at(-1).auth, "Bearer test-token");
});

test("writes with the current sha; stale sha reports a conflict instead of overwriting", async () => {
  const cur = await storage.get("data/profile.json");
  const ok = await storage.put("data/profile.json", Buffer.from('{"name":"B"}\n'), { sha: cur.sha, message: "m" });
  assert.equal(ok.commit, `c${commitN}`);
  const stale = await storage.put("data/profile.json", Buffer.from('{"name":"C"}\n'), { sha: cur.sha, message: "m" });
  assert.equal(stale.conflict, true);
  assert.equal(files.get("data/profile.json").toString(), '{"name":"B"}\n');
});

test("files over 1 MB are fetched raw", async () => {
  const big = Buffer.alloc(1.5 * 1024 * 1024, 7);
  files.set("public/uploads/cv/big-abc123.pdf", big);
  const f = await storage.get("public/uploads/cv/big-abc123.pdf");
  assert.equal(f.content.length, big.length);
  assert.equal(calls.at(-1).accept, "application/vnd.github.raw+json");
});

test("only allow-listed paths can be touched", async () => {
  for (const p of ["package.json", "api/content.js", ".env", "data/../package.json", "public/uploads/projects/../../x", "public/index.html", "vercel.json", "public/uploads/evil/x.png"]) {
    await assert.rejects(() => storage.get(p), /Path not allowed/, p);
    await assert.rejects(() => storage.put(p, Buffer.from("x"), { message: "m" }), /Path not allowed/, p);
  }
});

test("lists uploads, deletes, and reports deployment status", async () => {
  const list = await storage.listUploads();
  assert.deepEqual(list.map((f) => f.path), ["public/uploads/cv/big-abc123.pdf"]);
  const cur = await storage.get("public/uploads/cv/big-abc123.pdf");
  assert.deepEqual(await storage.remove("public/uploads/cv/big-abc123.pdf", { sha: cur.sha, message: "m" }), { ok: true });
  const h = await storage.history();
  assert.equal(h.commits[0].message, "content(profile): update");
  assert.equal(h.deploy.state, "success");
});

test("an invalid token surfaces as a configuration error, not a crash", async () => {
  const saved = globalThis.fetch;
  globalThis.fetch = async () => new Response('{"message":"Bad credentials"}', { status: 401 });
  await assert.rejects(() => storage.get("data/profile.json"), /GITHUB_TOKEN is invalid/);
  globalThis.fetch = saved;
});
