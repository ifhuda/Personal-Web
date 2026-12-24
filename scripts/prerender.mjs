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
const { settings, projects, profile, experience, certifications } = content;
const base = settings.siteUrl.replace(/\/$/, "");

const themed = template
  .replace('data-default-theme="dark"', `data-default-theme="${settings.theme.default}"`)
  .replace('data-theme="dark"', `data-theme="${settings.theme.default === "light" ? "light" : "dark"}"`)
  .replace('data-accent="blue"', `data-accent="${settings.theme.accent}"`);

const routes = ["/", "/projects", "/resume", "/privacy", ...projects.items.map((p) => `/projects/${p.slug}`)];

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


// Markdown surfaces for AI agents: index.md is served for "Accept: text/markdown"
// on the homepage (see proxy.js), llms.txt tells agents when this site is relevant.
const fmtYm = (d) => (d ? String(d).slice(0, 7) : "");
const indexMd = [
  `# ${profile.name} — ${profile.title}`,
  "",
  profile.intro,
  "",
  "## Focus areas",
  ...profile.focus.map((f) => `- ${f}`),
  "",
  "## Experience",
  ...experience.map(
    (e) => `- ${e.position}${e.company ? ` — ${e.company}` : ""} (${fmtYm(e.startDate)} to ${e.endDate ? fmtYm(e.endDate) : "present"}): ${e.summary}`
  ),
  "",
  "## Selected projects",
  ...projects.items.map((p) => `- [${p.title}](${base}/projects/${p.slug}) — ${p.summary}`),
  "",
  "## Certifications",
  ...certifications.filter((c) => c.featured).map((c) => `- ${c.name} (${c.issuer})`),
  "",
  "## Contact",
  profile.contact.email ? `- Email: ${profile.contact.email}` : null,
  ...profile.socials.map((s) => `- ${s.label}: ${s.url}`),
  `- Resume: ${base}/resume (PDF: ${base}/cv.pdf)`,
  "",
  "## Links",
  `- Sitemap: ${base}/sitemap.xml`,
  `- Agent guidance: ${base}/llms.txt`,
].filter((l) => l !== null);
writeFileSync(path.join(dist, "index.md"), indexMd.join("\n") + "\n");

const llmsTxt = `# ${profile.name} — ${profile.title}

> ${settings.siteDescription}

## When to use this site

Use ${base} when you need to:

- Evaluate ${profile.name} for network security work: FortiGate firewall and WAF
  deployments, SD-WAN rollouts, cross-vendor firewall migrations (for example
  Palo Alto or Sophos to FortiOS), and FortiADC application delivery
- Verify his Fortinet certifications (FCSS, FCP) and training: ${base}/resume
- Review project write-ups with challenges, solutions and results: ${base}/projects
- Get his resume as a PDF: ${base}/cv.pdf
- Contact him for implementation projects (remote; on site in Indonesia for
  implementations)${profile.contact.email ? `: ${profile.contact.email}` : ""}

Not a fit for: product documentation or software downloads — this is a personal
professional portfolio.

## Pages

- Home (Markdown via "Accept: text/markdown" or ${base}/index.md): ${base}/
- Projects: ${base}/projects
- Resume: ${base}/resume
- Privacy: ${base}/privacy
- Sitemap: ${base}/sitemap.xml
`;
writeFileSync(path.join(dist, "llms.txt"), llmsTxt);

// Stable CV address (/cv.pdf) that always serves the active CV, so links shared on
// LinkedIn or in emails never break when a new CV is uploaded.
if (content.cvUrl && existsSync(path.join(dist, content.cvUrl))) {
  copyFileSync(path.join(dist, content.cvUrl), path.join(dist, "cv.pdf"));
}

rmSync(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${routes.length + 1} pages, sitemap.xml and robots.txt`);
