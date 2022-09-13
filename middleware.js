import { NextRequest, NextResponse } from "next/server";
import { verify } from "./components/util_ssr";

// https://github.com/vercel/next.js/discussions/38227
export async function middleware(req) {
  const JWTsecret = process.env.SECRET;

  const jwt = req.cookies.get("JWTCookie");
  const url = req.nextUrl.clone();

  if (req.url.includes("/app")) {
    if (jwt === undefined) {
      console.log("jwt not there");
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }

    try {
      await verify({ token: jwt, secret: JWTsecret });
      return NextResponse.next();
    } catch (error) {
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}
