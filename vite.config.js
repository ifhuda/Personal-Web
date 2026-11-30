import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { contentPlugin } from "./scripts/content-plugin.mjs";

// Three builds (see package.json "build"): the public site, the admin app, and the SSR bundle
// used for prerendering. Site and admin are built separately so visitors never download
// any admin code — not even shared router/icon chunks.
export default defineConfig(({ isSsrBuild, mode }) => ({
  plugins: [react(), tailwindcss(), contentPlugin()],
  resolve: {
    alias: { "@shared": resolve(import.meta.dirname, "shared") },
  },
  build: isSsrBuild
    ? { outDir: ".ssr", emptyOutDir: true, copyPublicDir: false }
    : {
        outDir: "dist",
        emptyOutDir: mode !== "admin",
        rollupOptions: {
          // Libraries change rarely, content changes often: keep them in separate files so a
          // content update only invalidates the small app chunk in visitors' caches.
          output: {
            manualChunks(id) {
              if (/node_modules\/(react|react-dom|scheduler|react-router|cookie|set-cookie-parser)\//.test(id)) return "vendor";
              if (id.includes("node_modules/lucide-react")) return "icons";
            },
          },
          input: mode === "admin" ? { admin: resolve(import.meta.dirname, "admin/index.html") } : { site: resolve(import.meta.dirname, "index.html") },
        },
      },
  ssr: { noExternal: ["react-router"] },
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:3001" },
  },
}));
