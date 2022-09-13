import { SignJWT } from "jose";

const JWTsecret = process.env.SECRET;

export async function sign({ payload, secret }) {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 60 * 60 * 24; // one day

  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(exp)
    .setIssuedAt(iat)
    .setNotBefore(iat)
    .sign(new TextEncoder().encode(secret));
}

export default async function handler(req, res) {
  const { username, password, db_names } = req.body;

  // authenticate a session and get my user ID
  const { session_id, user_id } = await fetch(
    "https://api.onepeloton.com/auth/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "pelotrack",
      },
      body: JSON.stringify({
        username_or_email: username,
        password: password,
      }),
    }
  ).then((response) => response.json());

  // const dbFound = db_names.map((db) => db.includes(user_id));
  const dbFound = db_names
    ? db_names.find((db) => db.includes(user_id))?.length > 0
    : false;
  // console.log(dbFound);

  if (session_id) {
    // create JWT signed token
    const JWTtoken = await sign({
      payload: {
        // exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 1, // 1 day
        session_id,
        user_id,
        dbFound,
      },
      secret: JWTsecret,
    });

    res.setHeader(
      "Set-Cookie",
      `JWTCookie=${JWTtoken}; httpOnly=true; secure=${
        process.env.NODE_ENV !== "development"
      }; sameSite=strict; max-age=${60 * 60 * 24 * 1}; path=/`
    );

    res.status(200).json({ error: false, message: "Success!" });
  } else {
    res.status(500).json({ error: true, message: "Invalid credentials!" });
  }
}
