/**
 * File app/api/auth/[...all]/route.ts berfungsi sebagai catch-all Route Handler
 * (/api/auth/*) untuk meneruskan seluruh permintaan HTTP GET dan POST terkait
 * autentikasi (login, registrasi, logout, & pengecekan sesi) ke instance Better Auth
 * yang telah dikonfigurasi di `lib/auth/index.ts`.
 */

import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/lib/auth/index';

// Ekspor handler GET dan POST bawaan Better Auth agar dikenali oleh Next.js App Router
export const { GET, POST } = toNextJsHandler(auth);
