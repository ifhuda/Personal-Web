// GET  ?list=1          → every file under public/uploads (for the media library)
// GET  ?path=/uploads/… → the file's bytes straight from the repository, so the admin can
//                         preview uploads before the next deployment has published them
// DELETE { path }       → removes an uploaded file
import { handler, readJson, send, getQuery, HttpError } from "./_lib/http.js";
import { requireAdmin } from "./_lib/session.js";
import { storage } from "./_lib/storage.js";
import { MIME } from "./_lib/files.js";
import { ASSET_RE } from "../shared/schema.js";

function toRepoPath(publicPath) {
  if (typeof publicPath !== "string" || !ASSET_RE.test(publicPath)) throw new HttpError(400, "Invalid file path.");
  return `public${publicPath}`;
}

export default handler(["GET", "DELETE"], async (req, res) => {
  const session = requireAdmin(req);

  if (req.method === "GET") {
    const q = getQuery(req);
    if (q.list) {
      const files = (await storage.listUploads()).map((f) => ({ path: f.path.replace(/^public/, ""), size: f.size }));
      return send(res, 200, { files });
    }
    const file = await storage.get(toRepoPath(q.path));
    if (!file) throw new HttpError(404, "File not found.");
    const ext = q.path.split(".").pop().replace("jpeg", "jpg");
    res.statusCode = 200;
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Content-Type-Options", "nosniff");
    // Images are sandboxed; PDFs are not, because a sandboxed document blocks the browser's PDF viewer.
    if (ext !== "pdf") res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    else res.setHeader("Content-Disposition", "inline");
    return res.end(file.content);
  }

  const { path } = await readJson(req, 4 * 1024);
  const repoPath = toRepoPath(path);
  const file = await storage.get(repoPath);
  if (!file) return send(res, 200, { deleted: false, missing: true });
  const r = await storage.remove(repoPath, { sha: file.sha, message: `delete: ${path} (by ${session.u} via CMS) [cms-upload]` });
  if (r.conflict) throw new HttpError(409, "The file changed while deleting. Reload and try again.");
  send(res, 200, { deleted: true });
});
