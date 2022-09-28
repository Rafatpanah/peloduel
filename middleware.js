import { NextRequest, NextResponse } from "next/server";
import { verify } from "./components/util_ssr";

// https://github.com/vercel/next.js/discussions/38227
export async function middleware(req) {
  let routeChanged = false;

  const JWTsecret = process.env.SECRET;

  const jwt = req.cookies.get("JWTCookie");
  const url = req.nextUrl.clone();

  console.log("middleware url", url.pathname);

  if (req.url.includes("/app")) {
    // console.log("middleware JWT", jwt);
    if (jwt === undefined) {
      console.log("jwt not there");
      url.pathname = "/login";
      routeChanged = true;
      return NextResponse.redirect(url);
    }

    try {
      await verify({ token: jwt, secret: JWTsecret });
      return NextResponse.next();
    } catch (error) {
      routeChanged = routeChanged;
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
  // if (routeChanged) {
  //   console.log("middleware redirect to", url.pathname);
  //   return NextResponse.redirect(url);
  // } else {
  //   return NextResponse.next();
  // }
}
