import { timingSafeEqual } from "node:crypto";
import { handler, getQuery, clientIp } from "../_lib/http.js";
import { config } from "../_lib/env.js";
import { cookie, cookieName, createSession, parseCookies, verifyValue } from "../_lib/session.js";
import { hit } from "../_lib/ratelimit.js";

function back(res, cfg, error, extraCookies = []) {
  res.statusCode = 302;
  res.setHeader("Set-Cookie", [cookie(cfg, "porto_oauth", "", { maxAge: 0, sameSite: "Lax" }), ...extraCookies]);
  res.setHeader("Location", error ? `/admin/login?error=${encodeURIComponent(error)}` : "/admin");
  res.setHeader("Cache-Control", "no-store");
  res.end();
}

export default handler(["GET"], async (req, res) => {
  const cfg = config();
  if (!cfg.oauthClientId || !cfg.oauthClientSecret || !cfg.allowedGithubUsers.length) return back(res, cfg, "not_configured");
  if (!(await hit(`oauth:ip:${clientIp(req)}`, 10, 15 * 60)).allowed) return back(res, cfg, "rate_limited");

  const { code, state } = getQuery(req);
  const expected = verifyValue(parseCookies(req)[cookieName(cfg, "porto_oauth")]);
  if (!code || !state || !expected || state.length !== expected.length || !timingSafeEqual(Buffer.from(state), Buffer.from(expected))) {
    return back(res, cfg, "state");
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: cfg.oauthClientId,
      client_secret: cfg.oauthClientSecret,
      code,
      redirect_uri: `${cfg.baseUrl}/api/auth/callback`,
    }),
  });
  const token = (await tokenRes.json().catch(() => ({}))).access_token;
  if (!token) return back(res, cfg, "exchange");

  const userRes = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "porto-cms" },
  });
  const login = String((await userRes.json().catch(() => ({}))).login || "").toLowerCase();
  if (!login || !cfg.allowedGithubUsers.includes(login)) return back(res, cfg, "not_allowed");

  // Capture the session cookie createSession sets, then send it with the cleared state cookie.
  const captured = [];
  createSession({ setHeader: (_k, v) => captured.push(v) }, { user: login, method: "github" });
  back(res, cfg, null, captured);
});
