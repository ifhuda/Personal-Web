// Vercel Routing Middleware (configured via "proxy" in vercel.json).
// Markdown content negotiation for AI agents (acceptmarkdown.com):
// - GET / with "Accept: text/markdown" serves the prerendered /index.md
// - unknown paths requested with "Accept: text/markdown" get a Markdown 404
import { next, rewrite } from "@vercel/functions";

// Public pages (keep in sync with the routes in scripts/prerender.mjs).
const PAGE = /^\/(projects(\/[a-z0-9-]+)?|resume|privacy)?\/?$/;

export default function proxy(request) {
  const url = new URL(request.url);
  const accept = request.headers.get("accept") || "";

  if (accept.includes("text/markdown")) {
    if (url.pathname === "/") {
      url.pathname = "/index.md";
      return rewrite(url);
    }
    if (!url.pathname.includes(".") && !PAGE.test(url.pathname)) {
      const base = url.origin;
      return new Response(
        `# 404 — Not found\n\nThe requested path does not exist on ${base}.\n\n` +
          `- Home (Markdown via Accept: text/markdown): ${base}/\n` +
          `- Sitemap: ${base}/sitemap.xml\n` +
          `- Agent guidance: ${base}/llms.txt\n`,
        { status: 404, headers: { "Content-Type": "text/markdown; charset=utf-8", Vary: "Accept" } }
      );
    }
  }
  return next();
}
