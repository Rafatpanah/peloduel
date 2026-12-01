import { allowMethod, readCookie, seal, SESSION } from "../../../lib/session";

export default async function modifyJWT(req, res) {
  if (!allowMethod(req, res, "POST")) return;
  const session = await readCookie(req, SESSION);
  if (!session)
    return res
      .status(401)
      .json({ error: true, message: "Sign in to continue." });
  const dbFound = req.body?.dbFound;
  if (typeof dbFound !== "boolean")
    return res
      .status(400)
      .json({ error: true, message: "Expected a boolean dbFound." });
  const { accessToken, user_id, exp } = session;
  const age = exp - Math.floor(Date.now() / 1000);
  if (age <= 0)
    return res
      .status(401)
      .json({ error: true, message: "Sign in to continue." });
  res.setHeader(
    "Set-Cookie",
    await seal(SESSION, { accessToken, user_id, dbFound }, age),
  );
  return res.status(200).json({ error: false });
}
