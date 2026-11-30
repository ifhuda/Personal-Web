import { createHash, timingSafeEqual } from "node:crypto";
import { handler, readJson, send, clientIp, HttpError } from "../_lib/http.js";
import { config } from "../_lib/env.js";
import { assertSameOrigin, createSession } from "../_lib/session.js";
import { verifyPassword } from "../_lib/password.js";
import { hit, reset } from "../_lib/ratelimit.js";

const digest = (s) => createHash("sha256").update(String(s)).digest();

export default handler(["POST"], async (req, res) => {
  assertSameOrigin(req);
  const cfg = config();
  if (!cfg.adminUsername || !cfg.adminPasswordHash) {
    throw new HttpError(503, "Password sign-in is not configured on this deployment.");
  }

  const ip = clientIp(req);
  const perIp = await hit(`login:ip:${ip}`, 5, 15 * 60);
  if (!perIp.allowed) {
    throw new HttpError(429, `Too many sign-in attempts. Try again in ${Math.ceil(perIp.retryAfter / 60)} minutes.`, {
      headers: { "Retry-After": String(perIp.retryAfter) },
    });
  }
  // Global cap protects the single admin account against distributed guessing.
  const global = await hit("login:global", 30, 60 * 60);
  if (!global.allowed) throw new HttpError(429, "Sign-in is temporarily locked. Try again later.");

  const body = await readJson(req, 4 * 1024);
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password || password.length > 256) throw new HttpError(400, "Enter your username and password.");

  const userOk = timingSafeEqual(digest(username.toLowerCase()), digest(cfg.adminUsername.toLowerCase()));
  // Always run scrypt, even for an unknown user, so timing does not reveal valid usernames.
  const passOk = await verifyPassword(password, userOk ? cfg.adminPasswordHash : null);
  if (!(userOk && passOk)) {
    throw new HttpError(401, "Wrong username or password.");
  }

  await reset(`login:ip:${ip}`);
  const s = createSession(res, { user: cfg.adminUsername, method: "password" });
  send(res, 200, { authenticated: true, user: s.u, method: "password", csrf: s.csrf, expiresAt: s.exp * 1000, backend: cfg.backend }, { "Set-Cookie": res.getHeader("Set-Cookie") });
});
