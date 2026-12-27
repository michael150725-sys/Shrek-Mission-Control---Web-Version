import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, safeNextPath, verifySessionToken } from "@/lib/auth";

// Every page and API route except the login page, the auth endpoints, and static assets
// requires a valid signed session cookie. If the passcode settings are missing, nothing gets in.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secret = process.env.SESSION_SECRET;
  const passcode = process.env.APP_PASSCODE;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const valid = secret && passcode && token ? await verifySessionToken(token, secret, passcode) : false;

  if (valid) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const next = safeNextPath(pathname + request.nextUrl.search);
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!login|api/auth|api/cron|_next/static|_next/image|favicon.ico|amv-.*\\.png).*)",
  ],
};
