// Static generation: renders every public route to HTML after `vite build`,
// then writes sitemap.xml and robots.txt. Output is plain static files — no server at runtime.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssrDir = path.join(root, ".ssr");

const { render, content } = await import(pathToFileURL(path.join(ssrDir, "entry-server.js")).href);
const template = readFileSync(path.join(dist, "index.html"), "utf8");
const { settings, projects } = content;
const base = settings.siteUrl.replace(/\/$/, "");

const themed = template
  .replace('data-default-theme="dark"', `data-default-theme="${settings.theme.default}"`)
  .replace('data-theme="dark"', `data-theme="${settings.theme.default === "light" ? "light" : "dark"}"`)
  .replace('data-accent="blue"', `data-accent="${settings.theme.accent}"`);

const routes = ["/", "/projects", "/resume", ...projects.items.map((p) => `/projects/${p.slug}`)];

function write(route, file) {
  const { html, head } = render(route);
  const out = themed.replace("<!--app-head-->", head).replace("<!--app-html-->", html);
  const target = path.join(dist, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, out);
}

for (const r of routes) write(r, r === "/" ? "index.html" : `${r.slice(1)}/index.html`);
write("/404", "404.html");

const today = content.buildTime.slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map((r) => {
    const p = projects.items.find((x) => `/projects/${x.slug}` === r);
    const prio = r === "/" ? "1.0" : p ? "0.6" : "0.8";
    return `  <url><loc>${base}${r === "/" ? "/" : r}</loc><lastmod>${today}</lastmod><priority>${prio}</priority></url>`;
  })
  .join("\n")}
</urlset>
`;
writeFileSync(path.join(dist, "sitemap.xml"), sitemap);
writeFileSync(
  path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n\nSitemap: ${base}/sitemap.xml\n`
);

// Stable CV address (/cv.pdf) that always serves the active CV, so links shared on
// LinkedIn or in emails never break when a new CV is uploaded.
if (content.cvUrl && existsSync(path.join(dist, content.cvUrl))) {
  copyFileSync(path.join(dist, content.cvUrl), path.join(dist, "cv.pdf"));
}

rmSync(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${routes.length + 1} pages, sitemap.xml and robots.txt`);
