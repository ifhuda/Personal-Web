// Vite plugin exposing `virtual:content` to the public site.
// Content is read from data/*.json at build time and baked into the static output.
// Draft projects are removed HERE, so they never reach the public bundle or HTML.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import { CONTENT_FILES } from "../shared/schema.js";
import { toPublicContent } from "../shared/public-content.js";

const VIRTUAL = "virtual:content";
const RESOLVED = "\0" + VIRTUAL;

// "Last updated" = time of the latest commit, so the client and SSR builds agree
// and the footer reflects the last real content change. Falls back to today's date.
function resolveBuildTime(root) {
  if (process.env.BUILD_TIME) return process.env.BUILD_TIME;
  try {
    const t = execSync("git log -1 --format=%cI", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (t) return new Date(t).toISOString();
  } catch {
    /* no git metadata available */
  }
  return new Date().toISOString().slice(0, 10) + "T00:00:00.000Z";
}

export function loadContent(root = process.cwd()) {
  const raw = {};
  for (const [key, { path: file }] of Object.entries(CONTENT_FILES)) {
    raw[key] = JSON.parse(readFileSync(path.join(root, file), "utf8"));
  }
  return toPublicContent(raw, { buildTime: resolveBuildTime(root) });
}

export function contentPlugin() {
  let root;
  return {
    name: "portfolio-content",
    configResolved(c) {
      root = c.root;
    },
    resolveId(id) {
      if (id === VIRTUAL) return RESOLVED;
    },
    load(id) {
      if (id !== RESOLVED) return;
      for (const { path: file } of Object.values(CONTENT_FILES)) this.addWatchFile(path.join(root, file));
      return `export default ${JSON.stringify(loadContent(root))};`;
    },
    handleHotUpdate({ file, server }) {
      if (file.includes(`${path.sep}data${path.sep}`) && file.endsWith(".json")) {
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      }
    },
  };
}
