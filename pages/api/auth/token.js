import { decodeJwt } from "jose";
import { PelotonError } from "../../../lib/peloton";
import {
  allowMethod,
  createPelotonSession,
  MAX_SESSION_AGE,
} from "../../../lib/session";

export const config = { api: { bodyParser: { sizeLimit: "4kb" } } };

export default async function importToken(req, res) {
  if (!allowMethod(req, res, "POST")) return;
  if (!process.env.SECRET) {
    return res.status(503).json({ message: "Peloton sign-in is unavailable." });
  }
  if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin") {
    return res.status(403).json({ message: "Open PeloDuel to connect your account." });
  }
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    return res.status(415).json({ message: "Expected a JSON request." });
  }

  const token = typeof req.body?.accessToken === "string" ? req.body.accessToken.trim() : "";
  let expiry;
  try {
    if (token.length > 2700) throw new Error();
    expiry = decodeJwt(token).exp;
  } catch {
    return res.status(400).json({ message: "Paste a valid Peloton access token." });
  }
  // The decoded expiration can only shorten the local session. Peloton authenticates the token.
  const age = Math.min(MAX_SESSION_AGE, expiry - Math.floor(Date.now() / 1000));
  if (!Number.isSafeInteger(expiry) || age <= 0) {
    return res.status(400).json({ message: "This token has expired or has no expiration. Use a fresh access token." });
  }

  try {
    res.setHeader("Set-Cookie", await createPelotonSession(token, age));
    return res.status(204).end();
  } catch (error) {
    if (error instanceof PelotonError && [401, 403].includes(error.status)) {
      return res.status(401).json({ message: "Peloton rejected this access token." });
    }
    if (error instanceof PelotonError && error.status === 429) {
      return res.status(429).json({ message: error.message });
    }
    return res.status(502).json({ message: "PeloDuel could not verify your token. Please try again." });
  }
}
