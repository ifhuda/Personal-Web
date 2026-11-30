import { handler, send } from "../_lib/http.js";
import { config } from "../_lib/env.js";
import { readSession } from "../_lib/session.js";

export default handler(["GET"], async (req, res) => {
  const cfg = config();
  const s = readSession(req);
  if (!s) {
    return send(res, 200, {
      authenticated: false,
      methods: {
        password: Boolean(cfg.adminUsername && cfg.adminPasswordHash),
        github: Boolean(cfg.oauthClientId && cfg.oauthClientSecret && cfg.allowedGithubUsers.length),
      },
    });
  }
  send(res, 200, { authenticated: true, user: s.u, method: s.m, csrf: s.csrf, expiresAt: s.exp * 1000, backend: cfg.backend });
});
