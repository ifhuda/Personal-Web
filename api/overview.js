import { handler, send } from "./_lib/http.js";
import { requireAdmin } from "./_lib/session.js";
import { storage } from "./_lib/storage.js";

export default handler(["GET"], async (req, res) => {
  requireAdmin(req);
  send(res, 200, await storage.history());
});
