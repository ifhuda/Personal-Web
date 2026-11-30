// `npm run dev`: Vite (site + admin) on :5173 and the API functions on :3001.
// Vite proxies /api → :3001, so the admin works exactly as it does on Vercel.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);
const api = spawn(process.execPath, ["scripts/api-server.mjs"], { stdio: "inherit", env: process.env });
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js"], { stdio: "inherit", env: process.env });
const stop = () => {
  api.kill();
  vite.kill();
  process.exit();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
api.on("exit", (c) => c && stop());
vite.on("exit", stop);
