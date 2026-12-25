/**
 * Guard Otorisasi Server-Side (DAL / REST API / Server Actions)
 * Acuan: docs/arsitektur.md §5.1 — Otorisasi & Anti-IDOR
 *
 * File ini memastikan setiap permintaan server-side memiliki sesi login yang sah,
 * selalu mengambil role & status verifikasi mahasiswa terbaru dari database PostgreSQL,
 * serta melempar AuthGuardError (401/403) jika syarat akses tidak terpenuhi.
 */

// Memastikan modul ini hanya dieksekusi di sisi server (tidak pernah bocor ke Client Component)
import 'server-only';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { logSecurityEvent } from '@/security/runtime/audit-logger';
import type { StudentStatus, UserRole } from '@/generated/prisma/client';

// Custom error yang membawa status HTTP 401 (belum login) atau 403 (tidak punya izin)
export class AuthGuardError extends Error {
  public readonly status: 401 | 403;

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = 'AuthGuardError';
    this.status = status;
  }
}

// Struktur data sesi terverifikasi yang dikembalikan oleh fungsi-fungsi guard
export interface VerifiedSessionContext {
  sessionId: string;
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  studentStatus: StudentStatus;
  campusDomain: string | null;
  campusName: string | null;
  isAvailable: boolean;
}

/**
 * Mengambil dan memvalidasi sesi aktif dari header permintaan atau Next.js `headers()`.
 * Selalu membaca atribut peran & status akademik terbaru dari PostgreSQL agar perubahan
 * role/verifikasi segera berlaku tanpa menunggu cookie kedaluwarsa.
 */
export async function requireSession(
  requestHeaders?: Headers
): Promise<VerifiedSessionContext> {
  // Gunakan header dari parameter (untuk Route Handler) atau headers() bawaan Next.js (untuk Server Component/Action)
  const hdrs = requestHeaders ?? (await headers());
  const session = await auth.api.getSession({ headers: hdrs });

  // Tolak dengan 401 jika tidak ditemukan sesi aktif pada request
  if (!session?.user?.id || !session?.session?.id) {
    // Catat penolakan akses anonim ke log keamanan terstruktur tanpa token/cookie
    logSecurityEvent('authz.denied', {
      ip: hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
      result: 'denied',
      reason: 'UNAUTHENTICATED',
    });
    throw new AuthGuardError(401, 'Autentikasi diperlukan untuk mengakses fitur ini.');
  }

  // Ambil atribut user terkini langsung dari PostgreSQL (bukan hanya mengandalkan cache cookie sesi)
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      studentStatus: true,
      campusDomain: true,
      campusName: true,
      isAvailable: true,
    },
  });

  // Tolak dengan 401 jika akun sudah dihapus dari database meski cookie masih ada
  if (!user) {
    throw new AuthGuardError(401, 'Sesi tidak valid atau akun sudah tidak tersedia.');
  }

  return {
    sessionId: session.session.id,
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    studentStatus: user.studentStatus,
    campusDomain: user.campusDomain,
    campusName: user.campusName,
    isAvailable: user.isAvailable,
  };
}

/**
 * Memastikan pengguna memiliki peran yang diminta (misal `requireRole('ADMIN')`).
 * Melempar 401 jika belum login, atau 403 jika perannya tidak sesuai.
 */
export async function requireRole(
  role: UserRole,
  requestHeaders?: Headers
): Promise<VerifiedSessionContext> {
  const session = await requireSession(requestHeaders);
  if (session.role !== role) {
    // Catat percobaan akses lintas peran (403) untuk deteksi DET-02
    logSecurityEvent(
      'authz.denied',
      {
        result: 'denied',
        reason: `ROLE_REQUIRED_${role}`,
      },
      { actorId: session.userId }
    );
    throw new AuthGuardError(403, `Akses ditolak: membutuhkan peran ${role}.`);
  }
  return session;
}

/**
 * Memastikan pengguna adalah Mahasiswa Aktif Terverifikasi (`studentStatus === 'VERIFIED'`).
 * Digunakan untuk mengunci fitur khusus mahasiswa seperti mengajukan proposal proyek atau membuka jasa.
 */
export async function requireVerifiedStudent(
  requestHeaders?: Headers
): Promise<VerifiedSessionContext> {
  const session = await requireSession(requestHeaders);
  if (session.studentStatus !== 'VERIFIED') {
    // Catat percobaan akses fitur khusus mahasiswa oleh akun belum terverifikasi
    logSecurityEvent(
      'authz.denied',
      {
        result: 'denied',
        reason: 'VERIFIED_STUDENT_REQUIRED',
      },
      { actorId: session.userId }
    );
    throw new AuthGuardError(
      403,
      'Akses ditolak: fitur ini khusus bagi Mahasiswa Aktif Terverifikasi (.ac.id / KTM).'
    );
  }
  return session;
}
