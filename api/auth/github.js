// Starts GitHub OAuth sign-in (optional; enabled when the OAuth env vars are set).
import { randomBytes } from "node:crypto";
import { handler, HttpError } from "../_lib/http.js";
import { config } from "../_lib/env.js";
import { cookie, signValue } from "../_lib/session.js";

export default handler(["GET"], async (req, res) => {
  const cfg = config();
  if (!cfg.oauthClientId || !cfg.oauthClientSecret || !cfg.allowedGithubUsers.length) {
    throw new HttpError(404, "GitHub sign-in is not configured.");
  }
  const state = randomBytes(24).toString("base64url");
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", cfg.oauthClientId);
  url.searchParams.set("redirect_uri", `${cfg.baseUrl}/api/auth/callback`);
  url.searchParams.set("state", state);
  url.searchParams.set("allow_signup", "false");
  // No scopes requested: we only need the public login name.
  res.statusCode = 302;
  // SameSite=Lax so the cookie survives the top-level redirect back from github.com.
  res.setHeader("Set-Cookie", cookie(cfg, "porto_oauth", signValue(state, 600), { maxAge: 600, sameSite: "Lax" }));
  res.setHeader("Location", url.toString());
  res.setHeader("Cache-Control", "no-store");
  res.end();
});
