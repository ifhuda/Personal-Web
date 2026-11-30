// Minimal static server that mimics Vercel's routing for local testing of `dist/`:
// clean URLs (/projects → projects/index.html), /admin/* → admin/index.html, 404.html.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve(process.argv[2] || "dist");
const port = Number(process.argv[3] || 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".pdf": "application/pdf", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain", ".ico": "image/x-icon", ".json": "application/json" };

async function file(p) {
  try { return (await stat(p)).isFile() ? p : null; } catch { return null; }
}

createServer(async (req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const safe = path.normalize(url).replace(/^(\.\.[/\\])+/, "");
  const base = path.join(dist, safe);
  if (!base.startsWith(dist)) { res.writeHead(400).end(); return; }
  let target = (await file(base)) || (await file(path.join(base, "index.html"))) || (await file(base + ".html"));
  let status = 200;
  if (!target && url.startsWith("/admin")) target = path.join(dist, "admin/index.html");
  if (!target) { target = path.join(dist, "404.html"); status = 404; }
  res.writeHead(status, { "content-type": types[path.extname(target)] || "application/octet-stream" });
  res.end(await readFile(target));
}).listen(port, () => console.log(`dist served on http://localhost:${port}`));
