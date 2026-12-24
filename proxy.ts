import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

/**
 * Proxy Penjaga Optimistik (Next.js 16 File Convention)
 * Memeriksa keberadaan cookie sesi Better Auth pada seluruh rute privat sebelum request diteruskan.
 * Catatan: Otorisasi peran (RBAC) dan kepemilikan objek tetap ditegakkan secara ketat di server (DAL).
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/masuk', request.url));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    '/proyek-saya/:path*',
    '/posting-proyek/:path*',
    '/etalase-saya/:path*',
    '/pesanan/:path*',
    '/dompet/:path*',
    '/chat/:path*',
    '/profil/:path*',
    '/verifikasi-mahasiswa/:path*',
    '/admin/:path*',
  ],
};
