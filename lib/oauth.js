import { createHash, randomBytes } from "node:crypto";
import {
  OAUTH,
  SESSION,
  MAX_SESSION_AGE,
  allowMethod,
  cookie,
  readCookie,
  seal,
} from "./session";
import { createPelotonClient } from "./peloton";

const issuer = "https://auth.onepeloton.com";
const audience = "https://api.onepeloton.com/";

export function oauthConfigured() {
  return Boolean(
    process.env.PELOTON_CLIENT_ID &&
    process.env.PELOTON_REDIRECT_URI &&
    process.env.SECRET,
  );
}

export async function startLogin(req, res) {
  if (!allowMethod(req, res, "POST")) return;
  if (!oauthConfigured())
    return res
      .status(503)
      .json({ error: true, message: "Peloton sign-in is not configured." });

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const query = new URLSearchParams({
    client_id: process.env.PELOTON_CLIENT_ID,
    redirect_uri: process.env.PELOTON_REDIRECT_URI,
    audience,
    scope: "openid peloton-api.members:default",
    response_type: "code",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  res.setHeader("Set-Cookie", await seal(OAUTH, { state, verifier }, 600));
  return res.redirect(303, issuer + "/authorize?" + query);
}

export async function finishLogin(req, res) {
  if (!allowMethod(req, res, "GET")) return;
  const pending = await readCookie(req, OAUTH);
  const clear = cookie(OAUTH, "", 0);
  res.setHeader("Set-Cookie", clear);
  const { code, state } = req.query;
  if (
    !pending ||
    state !== pending.state ||
    typeof code !== "string" ||
    !code
  ) {
    return res.redirect(303, "/login?error=authorization");
  }
  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.PELOTON_CLIENT_ID,
      redirect_uri: process.env.PELOTON_REDIRECT_URI,
      code_verifier: pending.verifier,
      code,
    });
    if (process.env.PELOTON_CLIENT_SECRET)
      body.set("client_secret", process.env.PELOTON_CLIENT_SECRET);
    const response = await fetch(issuer + "/oauth/token", {
      method: "POST",
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Token exchange failed");
    const { access_token, expires_in, token_type } = await response.json();
    const age = Math.min(MAX_SESSION_AGE, Number(expires_in));
    if (
      !access_token ||
      token_type?.toLowerCase() !== "bearer" ||
      !Number.isInteger(age) ||
      age <= 0
    )
      throw new Error("Invalid token response");
    const me = await createPelotonClient(access_token).me();
    if (!me.id) throw new Error("Missing Peloton member ID");
    const session = await seal(
      SESSION,
      { accessToken: access_token, user_id: me.id, dbFound: false },
      age,
    );
    res.setHeader("Set-Cookie", [clear, session]);
    return res.redirect(303, "/app");
  } catch {
    return res.redirect(303, "/login?error=authorization");
  }
}
