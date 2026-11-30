import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { contentPlugin } from "./scripts/content-plugin.mjs";

// Three builds (see package.json "build"): the public site, the admin app, and the SSR bundle
// used for prerendering. Site and admin are built separately so visitors never download
// any admin code — not even shared router/icon chunks.
export default defineConfig(({ isSsrBuild, mode }) => ({
  plugins: [react(), contentPlugin()],
  resolve: {
    alias: { "@shared": resolve(__dirname, "shared") },
  },
  build: isSsrBuild
    ? { outDir: ".ssr", emptyOutDir: true, copyPublicDir: false }
    : {
        outDir: "dist",
        emptyOutDir: mode !== "admin",
        rollupOptions: {
          input: mode === "admin" ? { admin: resolve(__dirname, "admin/index.html") } : { site: resolve(__dirname, "index.html") },
        },
      },
  ssr: { noExternal: ["react-router"] },
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:3001" },
  },
}));
