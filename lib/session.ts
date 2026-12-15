import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { AcademicStatus, UnifiedAccountType } from "@/types";

/**
 * MODUL PENGELOLAAN SESI & COOKIE KEAMANAN TINGGI (PEKAN 5 PAW — UNIFIED ACCOUNT v0.3)
 *
 * Mengimplementasikan pola Session Tanpa Status (Stateless Signed Cookie / JWT)
 * menggunakan kriptografi algoritma HS256 dengan secret key terlindungi.
 * Penanda 'server-only' mencegah modul bocor atau terimpor ke Client Component.
 *
 * Mendukung status akun terpadu Studance:
 * - Guest (null)
 * - User Umum (`role: "CLIENT"`, `isVerifiedStudent: false`)
 * - Mahasiswa Terverifikasi (`role: "STUDENT"`, `isVerifiedStudent: true`, `academicStatus: "aktif" | "sibuk"`)
 * - Administrator (`role: "ADMIN"`, `isAdmin: true`)
 */

export interface SessionUser {
  id: string;
  nama: string;
  email: string;
  role: "STUDENT" | "CLIENT" | "ADMIN";
  campusName?: string;
  major?: string;
  nim?: string;
  isVerifiedStudent?: boolean;
  isAdmin?: boolean;
  academicStatus?: AcademicStatus;
}

export function resolveAccountType(user: SessionUser | null): UnifiedAccountType {
  if (!user) return "guest";
  if (user.isAdmin || user.role === "ADMIN") return "admin";
  if (user.isVerifiedStudent) return "mahasiswa";
  return "user";
}

const COOKIE_NAME = "sesi";
const DELAPAN_JAM = 60 * 60 * 8; // 8 jam masa aktif (dalam detik)

/**
 * Mengambil kunci rahasia HMAC-SHA256 dari variabel lingkungan
 */
function dapatkanKunciRahasia(): Uint8Array {
  const rahasia =
    process.env.SESSION_SECRET ||
    "studance-default-jwt-secret-key-32-chars-minimum-paw-crypto-2026";
  return new TextEncoder().encode(rahasia);
}

/**
 * Membuat token JWT sesi bertanda tangan dan menyimpannya ke cookie HttpOnly yang aman
 */
export async function buatSession(user: SessionUser): Promise<void> {
  const kunci = dapatkanKunciRahasia();
  const isAdmin = Boolean(user.isAdmin || user.role === "ADMIN");
  const isVerifiedStudent = Boolean(
    !isAdmin && (user.isVerifiedStudent ?? user.role === "STUDENT")
  );
  const academicStatus: AcademicStatus =
    user.academicStatus === "sibuk" ? "sibuk" : "aktif";

  const token = await new SignJWT({
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: isAdmin ? "ADMIN" : isVerifiedStudent ? "STUDENT" : user.role,
    campusName: user.campusName,
    major: user.major,
    nim: user.nim,
    isVerifiedStudent,
    isAdmin,
    academicStatus,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(kunci);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DELAPAN_JAM,
  });
}

/**
 * Membaca cookie sesi, memverifikasi tanda tangan digital HS256,
 * serta memastikan integritas dan masa berlaku payload.
 */
export async function bacaSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const kunci = dapatkanKunciRahasia();
    const { payload } = await jwtVerify(token, kunci);

    if (!payload.id || !payload.email || !payload.role) {
      return null;
    }

    const validRoles: Array<SessionUser["role"]> = ["STUDENT", "CLIENT", "ADMIN"];
    const role = validRoles.includes(payload.role as SessionUser["role"])
      ? (payload.role as SessionUser["role"])
      : "CLIENT";

    const isAdmin =
      typeof payload.isAdmin === "boolean"
        ? payload.isAdmin
        : role === "ADMIN";

    const isVerifiedStudent =
      typeof payload.isVerifiedStudent === "boolean"
        ? payload.isVerifiedStudent
        : !isAdmin && role === "STUDENT";

    const academicStatus: AcademicStatus =
      payload.academicStatus === "sibuk" ? "sibuk" : "aktif";

    return {
      id: String(payload.id),
      nama: String(payload.nama || payload.name || payload.email),
      email: String(payload.email),
      role,
      campusName: payload.campusName ? String(payload.campusName) : undefined,
      major: payload.major ? String(payload.major) : undefined,
      nim: payload.nim ? String(payload.nim) : undefined,
      isVerifiedStudent,
      isAdmin,
      academicStatus,
    };
  } catch {
    // Verifikasi gagal (token rusak, dimanipulasi, atau kedaluwarsa)
    return null;
  }
}

/**
 * Memperbarui sebagian atribut pada sesi pengguna aktif (misal: toggle status akademik aktif/sibuk atau aktivasi verifikasi mahasiswa)
 */
export async function perbaruiSession(
  patch: Partial<Omit<SessionUser, "id" | "email">>
): Promise<SessionUser | null> {
  const current = await bacaSession();
  if (!current) return null;

  const updated: SessionUser = {
    ...current,
    ...patch,
  };

  await buatSession(updated);
  return updated;
}

/**
 * Mencabut sesi aktif dengan menghapus cookie sesi di peramban
 */
export async function hapusSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
