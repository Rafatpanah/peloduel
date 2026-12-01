import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { createPelotonClient, PelotonError } from "./peloton";

export const SESSION = "JWTCookie";
export const OAUTH = "peloduel_oauth";
export const MAX_SESSION_AGE = 24 * 60 * 60;

function key() {
  if (!process.env.SECRET) throw new Error("Set SECRET to enable sign-in.");
  return createHash("sha256").update(process.env.SECRET).digest();
}

export function cookie(name, value, age) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return (
    name +
    "=" +
    value +
    "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
    age +
    secure
  );
}

export async function seal(name, data, age) {
  const token = await new EncryptJWT(data)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience(name)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + age)
    .encrypt(key());
  return cookie(name, token, age);
}

export async function createPelotonSession(accessToken, age) {
  const expiresAt = Math.floor(Date.now() / 1000) + age;
  const member = await createPelotonClient(accessToken).me();
  if (typeof member.id !== "string" || !member.id) {
    throw new PelotonError(502);
  }
  const remaining = expiresAt - Math.floor(Date.now() / 1000);
  if (remaining <= 0) throw new PelotonError(401);
  return seal(SESSION, { accessToken, user_id: member.id, dbFound: false }, remaining);
}

export async function readCookie(req, name) {
  const value = req.cookies[name];
  if (!value || !process.env.SECRET) return null;
  const secret = key();
  try {
    const { payload } = await jwtDecrypt(value, secret, {
      audience: name,
      keyManagementAlgorithms: ["dir"],
      contentEncryptionAlgorithms: ["A256GCM"],
    });
    return payload;
  } catch {
    return null;
  }
}

export function loginRedirect(res) {
  res.setHeader("Set-Cookie", cookie(SESSION, "", 0));
  return { redirect: { permanent: false, destination: "/login" } };
}

export function withSession(load) {
  return async function getServerSideProps(context) {
    const { req, res } = context;
    res.setHeader("Cache-Control", "private, no-store");
    const session = await readCookie(req, SESSION);
    if (!session) return loginRedirect(res);
    try {
      return await load(
        context,
        session,
        createPelotonClient(session.accessToken),
      );
    } catch (error) {
      if (!(error instanceof PelotonError)) throw error;
      if (error.status === 401) return loginRedirect(res);
      res.statusCode = error.status === 429 ? 429 : 502;
      return { props: { serviceError: error.message } };
    }
  };
}

export function allowMethod(req, res, method) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method === method) return true;
  res.setHeader("Allow", method);
  res.status(405).json({ error: true, message: "Method not allowed." });
  return false;
}
