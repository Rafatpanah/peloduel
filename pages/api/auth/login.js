import { sign } from "jsonwebtoken";

const JWTsecret = process.env.SECRET;

export default async function handler(req, res) {
  const { username, password } = req.body;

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

  if (session_id) {
    // create JWT signed token
    const JWTtoken = sign(
      {
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 1, // 1 day
        session_id,
        user_id,
      },
      JWTsecret
    );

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
