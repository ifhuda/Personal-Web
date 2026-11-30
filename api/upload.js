// Uploads an image or PDF into public/uploads/<kind>/ in the repository.
// Upload commits are tagged [cms-upload] so Vercel skips deploying them on their own
// (see scripts/vercel-ignore.sh); the file goes live with the next content save.
import { handler, readJson, send, HttpError } from "./_lib/http.js";
import { requireAdmin } from "./_lib/session.js";
import { storage } from "./_lib/storage.js";
import { validateUpload } from "./_lib/files.js";
import { hit } from "./_lib/ratelimit.js";

export default handler(["POST"], async (req, res) => {
  const session = requireAdmin(req);
  const limit = await hit(`upload:${session.u}`, 40, 10 * 60);
  if (!limit.allowed) throw new HttpError(429, "Too many uploads in a short time. Wait a few minutes.");

  // Vercel caps request bodies at 4.5 MB; 3 MB of file is ~4 MB as base64.
  const body = await readJson(req, 4.4 * 1024 * 1024);
  const file = validateUpload({ kind: body.kind, filename: body.filename, data: body.data });

  const result = await storage.put(file.repoPath, file.buffer, {
    message: `upload: ${file.publicPath} (by ${session.u} via CMS) [cms-upload]`,
  });
  if (result.conflict) throw new HttpError(409, "A file with that name already exists. Try again.");
  send(res, 201, { path: file.publicPath, size: file.buffer.length, mime: file.mime });
});
