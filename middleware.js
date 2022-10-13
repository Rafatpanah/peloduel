import { NextResponse } from "next/server";
import { verify } from "./components/util_ssr";

export default async function middleware(req) {
  const useMiddleWare = false;

  if (useMiddleWare) {
    let routeChanged = false;

    const JWTsecret = process.env.SECRET;

    const jwt = req.cookies.get("JWTCookie");
    const url = req.nextUrl.clone();

    if (req.url.includes("/app")) {
      console.log("middleware request url", req.url);

      // console.log("middleware JWT", jwt);
      if (jwt === undefined) {
        console.log("jwt not there");
        url.pathname = "/login";
        routeChanged = true;
        console.log("middleware redirect to:", url);
        return NextResponse.redirect(url);
        // return NextResponse.rewrite(url);
      }

      try {
        await verify({ token: jwt, secret: JWTsecret });
        return NextResponse.next();
      } catch (error) {
        routeChanged = routeChanged;
        url.pathname = "/login";
        console.log("middleware redirect to:", url);
        return NextResponse.redirect(url);
        // return NextResponse.rewrite(url);
      }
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
