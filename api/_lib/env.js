// Server-side configuration. Everything here comes from Vercel Environment Variables
// and is never bundled into the browser (files under /api are not part of the Vite build).

export class ConfigError extends Error {}

const get = (k, d = "") => (process.env[k] ?? d).trim();

export function config() {
  const backend = get("CONTENT_BACKEND", "github");
  const onVercel = Boolean(process.env.VERCEL);
  if (backend === "local" && onVercel) {
    throw new ConfigError("CONTENT_BACKEND=local is for local development only and is refused on Vercel.");
  }
  const baseUrl = get("BASE_URL", "https://porto.gaptech.cloud").replace(/\/$/, "");
  const secure = baseUrl.startsWith("https://") || onVercel;

  const origins = new Set([new URL(baseUrl).origin]);
  for (const v of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) if (v) origins.add(`https://${v}`);
  for (const o of get("ADMIN_EXTRA_ORIGINS").split(",").map((s) => s.trim()).filter(Boolean)) origins.add(o);

  return {
    backend,
    baseUrl,
    secure,
    allowedOrigins: origins,
    sessionSecret: get("SESSION_SECRET"),
    sessionTtlHours: Math.min(Math.max(Number(get("SESSION_TTL_HOURS", "8")) || 8, 1), 72),
    adminUsername: get("ADMIN_USERNAME"),
    adminPasswordHash: get("ADMIN_PASSWORD_HASH"),
    allowedGithubUsers: get("ADMIN_ALLOWED_USERS")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    oauthClientId: get("GITHUB_OAUTH_CLIENT_ID"),
    oauthClientSecret: get("GITHUB_OAUTH_CLIENT_SECRET"),
    github: {
      token: get("GITHUB_TOKEN"),
      owner: get("GITHUB_OWNER"),
      repo: get("GITHUB_REPO"),
      branch: get("GITHUB_BRANCH", "main"),
    },
    upstash: { url: get("UPSTASH_REDIS_REST_URL"), token: get("UPSTASH_REDIS_REST_TOKEN") },
  };
}

export function requireSessionSecret(cfg) {
  if (cfg.sessionSecret.length < 32) {
    throw new ConfigError("SESSION_SECRET is missing or shorter than 32 characters.");
  }
}
