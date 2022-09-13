import { SignJWT, jwtVerify } from "jose";

const verify = async ({ token, secret }) => {
  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
  return payload;
};

const sign = async ({ payload, secret }) => {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 60 * 60 * 24; // one day

  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(exp)
    .setIssuedAt(iat)
    .setNotBefore(iat)
    .sign(new TextEncoder().encode(secret));
};

export { sign, verify };
