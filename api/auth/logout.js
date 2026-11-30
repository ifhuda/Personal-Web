import { handler, send } from "../_lib/http.js";
import { assertSameOrigin, clearSession } from "../_lib/session.js";

export default handler(["POST"], async (req, res) => {
  assertSameOrigin(req);
  clearSession(res);
  send(res, 200, { authenticated: false }, { "Set-Cookie": res.getHeader("Set-Cookie") });
});
