import { NextRequest, NextResponse } from "next/server";

export const config = {
  matcher: "/app/:path*",
};

export async function middleware(req) {
  const JWTCookie = req.cookies.get("JWTCookie") ?? null;

  // redirect if the user token does not exist
  if (!JWTCookie) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}
