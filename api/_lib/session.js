// Stateless signed session cookie (HMAC-SHA256). No database needed.
// Cookie: HttpOnly, Secure (in production), SameSite=Strict, __Host- prefix.
// Rotating SESSION_SECRET in Vercel signs everyone out immediately.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { config, requireSessionSecret } from "./env.js";
import { HttpError } from "./http.js";

const b64u = (buf) => Buffer.from(buf).toString("base64url");

function sign(payload, secret) {
  const body = b64u(JSON.stringify(payload));
  const mac = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verify(token, secret) {
  if (typeof token !== "string" || token.length > 2048) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", secret).update(body).digest();
  let given;
  try {
    given = Buffer.from(mac, "base64url");
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export const cookieName = (cfg, name = "porto_admin") => (cfg.secure ? `__Host-${name}` : name);

export function cookie(cfg, name, value, { maxAge, sameSite = "Strict" } = {}) {
  const parts = [`${cookieName(cfg, name)}=${encodeURIComponent(value)}`, "Path=/", "HttpOnly", `SameSite=${sameSite}`];
  if (cfg.secure) parts.push("Secure");
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`);
  return parts.join("; ");
}

export function createSession(res, { user, method }) {
  const cfg = config();
  requireSessionSecret(cfg);
  const now = Math.floor(Date.now() / 1000);
  const ttl = cfg.sessionTtlHours * 3600;
  const payload = { u: user, m: method, iat: now, exp: now + ttl, csrf: b64u(randomBytes(24)) };
  res.setHeader("Set-Cookie", cookie(cfg, "porto_admin", sign(payload, cfg.sessionSecret), { maxAge: ttl }));
  return payload;
}

export function clearSession(res) {
  res.setHeader("Set-Cookie", cookie(config(), "porto_admin", "", { maxAge: 0 }));
}

export function readSession(req) {
  const cfg = config();
  requireSessionSecret(cfg);
  return verify(parseCookies(req)[cookieName(cfg)], cfg.sessionSecret);
}

/** Short-lived signed value for the OAuth state cookie. */
export function signValue(value, ttlSeconds) {
  const cfg = config();
  requireSessionSecret(cfg);
  return sign({ v: value, exp: Math.floor(Date.now() / 1000) + ttlSeconds }, cfg.sessionSecret);
}
export function verifyValue(token) {
  const cfg = config();
  requireSessionSecret(cfg);
  return verify(token, cfg.sessionSecret)?.v ?? null;
}

/** Rejects requests whose Origin/Referer is not this site (CSRF defence layer 1). */
export function assertSameOrigin(req) {
  const cfg = config();
  const origin = req.headers.origin || (req.headers.referer ? safeOrigin(req.headers.referer) : null);
  const allowed = new Set(cfg.allowedOrigins);
  if (!cfg.secure) {
    // local development
    allowed.add("http://localhost:5173");
    allowed.add("http://127.0.0.1:5173");
    allowed.add("http://localhost:3001");
  }
  if (!origin || !allowed.has(origin)) throw new HttpError(403, "Request origin not allowed.");
}

function safeOrigin(u) {
  try {
    return new URL(u).origin;
  } catch {
    return null;
  }
}

/**
 * Guards every admin endpoint. For state-changing methods it also enforces
 * same-origin and the per-session CSRF token sent in the X-CSRF-Token header (layer 2).
 */
export function requireAdmin(req) {
  const session = readSession(req);
  if (!session) throw new HttpError(401, "Sign in to continue.", { code: "unauthenticated" });
  if (!["GET", "HEAD"].includes(req.method)) {
    assertSameOrigin(req);
    const sent = Buffer.from(String(req.headers["x-csrf-token"] || ""));
    const expected = Buffer.from(session.csrf);
    if (sent.length !== expected.length || !timingSafeEqual(sent, expected)) {
      throw new HttpError(403, "Security token missing or expired. Reload the page and try again.", { code: "csrf" });
    }
  }
  return session;
}
