// Content storage. Production: GitHub repository via the REST API (Contents + Git Trees).
// Development: CONTENT_BACKEND=local reads/writes the working tree instead (refused on Vercel).
//
// Every path is checked against an allow-list BEFORE any I/O: only data/*.json files from the
// content registry and files inside public/uploads/<kind>/ can ever be read, written or deleted.
import { createHash } from "node:crypto";
import { readFile, writeFile, unlink, readdir, stat, mkdir } from "node:fs/promises";
import path from "node:path";
import { CONTENT_FILES, UPLOAD_KINDS } from "../../shared/schema.js";
import { config, ConfigError } from "./env.js";
import { HttpError } from "./http.js";

const CONTENT_PATHS = new Set(Object.values(CONTENT_FILES).map((f) => f.path));
const UPLOAD_PATH_RE = new RegExp(`^public/uploads/(${UPLOAD_KINDS.join("|")})/[a-z0-9][a-z0-9._-]{0,120}$`);

export function assertAllowedPath(p) {
  if (typeof p !== "string" || p.includes("..") || p.includes("\\") || p.includes("//")) {
    throw new HttpError(400, "Path not allowed.");
  }
  if (!CONTENT_PATHS.has(p) && !UPLOAD_PATH_RE.test(p)) throw new HttpError(400, "Path not allowed.");
  return p;
}

/* ------------------------------ GitHub ------------------------------ */

function gh() {
  const { github } = config();
  if (!github.token || !github.owner || !github.repo) {
    throw new ConfigError("GITHUB_TOKEN, GITHUB_OWNER and GITHUB_REPO must be set.");
  }
  return github;
}

async function ghFetch(apiPath, { method = "GET", body, accept = "application/vnd.github+json" } = {}) {
  const { token } = gh();
  const r = await fetch(`https://api.github.com${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: accept,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "porto-cms",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return r;
}

const enc = (p) => p.split("/").map(encodeURIComponent).join("/");

async function ghError(r, what) {
  let detail = "";
  try {
    detail = (await r.json()).message || "";
  } catch {
    /* ignore */
  }
  if (r.status === 401) return new ConfigError("GITHUB_TOKEN is invalid or expired.");
  if (r.status === 403 && /rate limit/i.test(detail)) return new HttpError(429, "GitHub rate limit reached. Try again in a few minutes.");
  if (r.status === 403 || r.status === 404) {
    return new ConfigError(`GitHub refused ${what} (${r.status}). Check the token has Contents read/write on ${gh().owner}/${gh().repo}.`);
  }
  return new HttpError(502, `GitHub error while ${what}: ${r.status} ${detail}`.trim());
}

const github = {
  async get(p) {
    const { owner, repo, branch } = gh();
    const r = await ghFetch(`/repos/${owner}/${repo}/contents/${enc(p)}?ref=${encodeURIComponent(branch)}`);
    if (r.status === 404) return null;
    if (!r.ok) throw await ghError(r, `reading ${p}`);
    const j = await r.json();
    if (j.type !== "file") throw new HttpError(400, "Not a file.");
    let content;
    if (j.content && j.encoding === "base64") content = Buffer.from(j.content, "base64");
    else {
      // Files over 1 MB: fetch raw bytes.
      const raw = await ghFetch(`/repos/${owner}/${repo}/contents/${enc(p)}?ref=${encodeURIComponent(branch)}`, {
        accept: "application/vnd.github.raw+json",
      });
      if (!raw.ok) throw await ghError(raw, `reading ${p}`);
      content = Buffer.from(await raw.arrayBuffer());
    }
    return { content, sha: j.sha };
  },

  async put(p, content, { sha, message }) {
    const { owner, repo, branch } = gh();
    const r = await ghFetch(`/repos/${owner}/${repo}/contents/${enc(p)}`, {
      method: "PUT",
      body: { message, content: content.toString("base64"), branch, ...(sha ? { sha } : {}) },
    });
    if (r.status === 409 || r.status === 422) return { conflict: true };
    if (!r.ok) throw await ghError(r, `writing ${p}`);
    const j = await r.json();
    return { sha: j.content.sha, commit: j.commit.sha, commitUrl: j.commit.html_url };
  },

  async remove(p, { sha, message }) {
    const { owner, repo, branch } = gh();
    const r = await ghFetch(`/repos/${owner}/${repo}/contents/${enc(p)}`, {
      method: "DELETE",
      body: { message, sha, branch },
    });
    if (r.status === 409 || r.status === 422) return { conflict: true };
    if (r.status === 404) return { missing: true };
    if (!r.ok) throw await ghError(r, `deleting ${p}`);
    return { ok: true };
  },

  async listUploads() {
    const { owner, repo, branch } = gh();
    const r = await ghFetch(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
    if (!r.ok) throw await ghError(r, "listing files");
    const j = await r.json();
    return j.tree
      .filter((t) => t.type === "blob" && t.path.startsWith("public/uploads/"))
      .map((t) => ({ path: t.path, size: t.size }));
  },

  async history() {
    const { owner, repo, branch } = gh();
    const r = await ghFetch(`/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&path=data&per_page=8`);
    if (!r.ok) throw await ghError(r, "reading history");
    const commits = (await r.json()).map((c) => ({
      sha: c.sha,
      message: c.commit.message.split("\n")[0],
      date: c.commit.committer?.date || c.commit.author?.date,
      url: c.html_url,
    }));
    // Deployment status: Vercel reports to GitHub as commit statuses. Optional — needs
    // "Commit statuses: read" on the token; silently skipped if not granted.
    let deploy = null;
    if (commits[0]) {
      const head = await ghFetch(`/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}/status`);
      if (head.ok) {
        const s = await head.json();
        const vercel = s.statuses.find((x) => /vercel/i.test(x.context)) || null;
        deploy = { state: vercel ? vercel.state : s.state, url: vercel?.target_url || null, sha: s.sha };
      }
    }
    return { commits, deploy };
  },
};

/* --------------------------- Local (dev) --------------------------- */

const ROOT = process.cwd();
const gitSha = (buf) => createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");

const local = {
  async get(p) {
    try {
      const content = await readFile(path.join(ROOT, p));
      return { content, sha: gitSha(content) };
    } catch (e) {
      if (e.code === "ENOENT") return null;
      throw e;
    }
  },
  async put(p, content, { sha }) {
    const cur = await local.get(p);
    if ((cur && cur.sha !== sha) || (!cur && sha)) return { conflict: true };
    await mkdir(path.dirname(path.join(ROOT, p)), { recursive: true });
    await writeFile(path.join(ROOT, p), content);
    return { sha: gitSha(content), commit: "local", commitUrl: null };
  },
  async remove(p, { sha }) {
    const cur = await local.get(p);
    if (!cur) return { missing: true };
    if (cur.sha !== sha) return { conflict: true };
    await unlink(path.join(ROOT, p));
    return { ok: true };
  },
  async listUploads() {
    const out = [];
    for (const kind of UPLOAD_KINDS) {
      const dir = path.join(ROOT, "public/uploads", kind);
      let names = [];
      try {
        names = await readdir(dir);
      } catch {
        continue;
      }
      for (const n of names) {
        const s = await stat(path.join(dir, n));
        if (s.isFile()) out.push({ path: `public/uploads/${kind}/${n}`, size: s.size });
      }
    }
    return out;
  },
  async history() {
    return { commits: [], deploy: null };
  },
};

function backend() {
  return config().backend === "local" ? local : github;
}

export const storage = {
  get: async (p) => backend().get(assertAllowedPath(p)),
  put: async (p, content, opts) => backend().put(assertAllowedPath(p), content, opts),
  remove: async (p, opts) => backend().remove(assertAllowedPath(p), opts),
  listUploads: async () => backend().listUploads(),
  history: async () => backend().history(),
};
