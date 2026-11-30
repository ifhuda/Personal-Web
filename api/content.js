// Read and save portfolio content (data/*.json) in the GitHub repository.
// Every save is validated against shared/schema.js and uses the file's git SHA for
// optimistic locking, so two editors can never silently overwrite each other.
import { handler, readJson, send, getQuery, HttpError } from "./_lib/http.js";
import { requireAdmin } from "./_lib/session.js";
import { storage } from "./_lib/storage.js";
import { hit } from "./_lib/ratelimit.js";
import { CONTENT_FILES, CONTENT_KEYS, formatIssues } from "../shared/schema.js";

const serialize = (data) => Buffer.from(JSON.stringify(data, null, 2) + "\n", "utf8");

async function readOne(key) {
  const file = await storage.get(CONTENT_FILES[key].path);
  if (!file) return { data: null, sha: null };
  return { data: JSON.parse(file.content.toString("utf8")), sha: file.sha };
}

function cleanMessage(m) {
  return String(m || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\[(cms-upload|skip[^\]]*)\]/gi, "") // content saves must always deploy
    .trim()
    .slice(0, 100);
}

export default handler(["GET", "PUT"], async (req, res) => {
  const session = requireAdmin(req);

  if (req.method === "GET") {
    const { file } = getQuery(req);
    if (file === "all") {
      const entries = await Promise.all(CONTENT_KEYS.map(async (k) => [k, await readOne(k)]));
      return send(res, 200, { files: Object.fromEntries(entries) });
    }
    if (!CONTENT_KEYS.includes(file)) throw new HttpError(400, "Unknown content file.");
    return send(res, 200, await readOne(file));
  }

  // PUT
  const limit = await hit(`write:${session.u}`, 60, 10 * 60);
  if (!limit.allowed) throw new HttpError(429, "Too many saves in a short time. Wait a few minutes.");

  const body = await readJson(req, 1.5 * 1024 * 1024);
  const { file, data, sha } = body;
  if (!CONTENT_KEYS.includes(file)) throw new HttpError(400, "Unknown content file.");
  if (sha !== null && typeof sha !== "string") throw new HttpError(400, "Missing file version (sha).");

  const parsed = CONTENT_FILES[file].schema.safeParse(data);
  if (!parsed.success) {
    throw new HttpError(422, "Some fields need fixing before saving.", { issues: formatIssues(parsed.error) });
  }
  const content = serialize(parsed.data);
  const path = CONTENT_FILES[file].path;

  const current = await storage.get(path);
  if (current && current.sha !== sha) {
    throw new HttpError(409, "This content was changed somewhere else since you opened it.", {
      code: "conflict",
      current: { data: JSON.parse(current.content.toString("utf8")), sha: current.sha },
    });
  }
  if (current && current.content.equals(content)) {
    return send(res, 200, { sha: current.sha, unchanged: true, data: parsed.data });
  }

  const label = CONTENT_FILES[file].label;
  const message = `content(${file}): ${cleanMessage(body.message) || `update ${label.toLowerCase()}`} (by ${session.u} via CMS)`;
  let result = await storage.put(path, content, { sha: current?.sha, message });
  if (result.conflict) {
    // Either someone else saved this file, or another commit landed on the branch at the same moment.
    const again = await storage.get(path);
    if (again && again.sha === current?.sha) result = await storage.put(path, content, { sha: again.sha, message });
    if (result.conflict) {
      throw new HttpError(409, "This content was changed somewhere else since you opened it.", {
        code: "conflict",
        current: again ? { data: JSON.parse(again.content.toString("utf8")), sha: again.sha } : null,
      });
    }
  }
  send(res, 200, { sha: result.sha, commit: result.commit, commitUrl: result.commitUrl, data: parsed.data });
});
