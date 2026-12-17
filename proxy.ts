import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/cookie";

/**
 * A cheap first check: no session cookie on a dashboard route means straight
 * to /login. The real check (does the session exist and is it unexpired?)
 * happens in requireUser().
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // Every page except the auth pages, Next.js internals and static files.
  matcher: ["/((?!login|register|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
