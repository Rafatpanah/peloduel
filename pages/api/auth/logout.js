// https://github.com/CompSciDev/Next.js-jwt-http-cookie-only/blob/main/nextjs-auth/pages/index.js

export default async function handler(req, res) {
  const JWTCookie = req.cookies.JWTCookie;

  if (!JWTCookie) {
    return res.json({ error: true, message: "User is not logged in." });
  } else {
    res.setHeader(
      "Set-Cookie",
      `JWTCookie=0; httpOnly=true; secure=${
        process.env.NODE_ENV !== "development"
      }; sameSite=strict; max-age=-1; path=/`
    );

    res.status(200).json({ error: false, message: "Successfuly logged out!" });
  }
}
