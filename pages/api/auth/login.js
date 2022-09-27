import { sign, verify } from "../../../components/util_ssr";

const JWTsecret = process.env.SECRET;

export default async function handler(req, res) {
  const { username, password, db_names } = req.body;

  const jwt = req.cookies.get("JWTCookie");
  if (jwt) {
    try {
      await verify({ token: jwt, secret: JWTsecret });
    } catch (error) {
      return res
        .status(500)
        .json({ error: true, message: "User is already logged in!" });
    }
  }

  if (username === undefined || password === undefined) {
    return res
      .status(500)
      .json({ error: true, message: "Username and/or password not provided!" });
  }

  try {
    // authenticate a session and get my user ID
    var { session_id, user_id } = await fetch(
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
  } catch (error) {
    return res
      .status(500)
      .json({ error: true, message: "Invalid response from Peloton API" });
  }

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
      `JWTCookie=${JWTtoken}; httpOnly=true; secure=${true}; sameSite=strict; max-age=${
        60 * 60 * 24 * 1
      }; path=/`
    );

    res.status(200).json({ error: false, message: "Success!" });
  } else {
    res.status(500).json({ error: true, message: "Invalid credentials!" });
  }
}
