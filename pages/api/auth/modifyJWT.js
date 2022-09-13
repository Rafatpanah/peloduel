import { sign } from "../../../components/util_ssr";

const JWTsecret = process.env.SECRET;

export default async function handler(req, res) {
  const { session_id, user_id, dbFound } = req.body;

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
