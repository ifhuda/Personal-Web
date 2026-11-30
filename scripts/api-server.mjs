// Runs the /api functions locally with plain Node (no Vercel CLI needed).
// Maps /api/foo/bar → api/foo/bar.js, like Vercel's file-based routing.
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();

export function startApiServer(port = 3001) {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const rel = pathname.replace(/^\/api\/?/, "");
    if (!pathname.startsWith("/api/") || !/^[a-z0-9/-]+$/.test(rel) || rel.split("/").some((s) => s.startsWith("_"))) {
      res.writeHead(404).end();
      return;
    }
    const file = path.join(root, "api", `${rel}.js`);
    if (!existsSync(file)) {
      res.writeHead(404, { "content-type": "application/json" }).end('{"error":"Not found"}');
      return;
    }
    const mod = await import(pathToFileURL(file).href);
    await mod.default(req, res);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);
  const port = Number(process.env.API_PORT || 3001);
  await startApiServer(port);
  console.log(`API on http://localhost:${port} (backend: ${process.env.CONTENT_BACKEND || "github"})`);
}
