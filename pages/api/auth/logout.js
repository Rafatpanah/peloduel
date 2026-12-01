import { allowMethod, cookie, SESSION, OAUTH } from "../../../lib/session";

export default function logout(req, res) {
  if (!allowMethod(req, res, "POST")) return;
  res.setHeader("Set-Cookie", [cookie(SESSION, "", 0), cookie(OAUTH, "", 0)]);
  return res.status(200).json({ error: false, message: "Logged out." });
}
