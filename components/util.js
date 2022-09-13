import crypto from "crypto";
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

const stringToColor = (string) => {
  if (!string) {
    string = "asdf";
  }
  const userHash = parseInt(
    crypto.createHash("sha1").update(string).digest("hex").slice(0, 11),
    16
  ).toString();
  const s = 255;
  return (
    "rgb(" +
    (userHash.slice(0, 3) % s) +
    "," +
    (userHash.slice(4, 7) % s) +
    "," +
    (userHash.slice(8, 11) % s) +
    ")"
  );
};

function random_rgba() {
  const o = Math.round,
    r = Math.random,
    s = 255;
  return `rgba(${o(r() * s)},${o(r() * s)},${o(r() * s)},1)`;
}
function random_rgb() {
  const o = Math.round,
    r = Math.random,
    s = 255;
  return "rgb(" + o(r() * s) + "," + o(r() * s) + "," + o(r() * s) + ")";
}

const capitalizeFirstLetter = (string) => {
  return string[0].toUpperCase() + string.slice(1);
};

export { stringToColor, sign, verify, capitalizeFirstLetter };
