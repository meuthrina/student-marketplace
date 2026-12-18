import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Proxy Penjaga Optimistik (Next.js 16 File Convention)
 * Memeriksa keberadaan cookie sesi Better Auth pada rute privat sebelum request diteruskan.
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/masuk", request.url));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: ["/proyek-saya/:path*", "/posting-proyek/:path*", "/admin/:path*"],
};
