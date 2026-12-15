import "server-only";
import {
  buatSession,
  bacaSession,
  perbaruiSession,
  hapusSession,
  resolveAccountType,
  type SessionUser,
} from "./session";
import type { AcademicStatus, UnifiedAccountType } from "@/types";

/**
 * Adapter kompatibilitas modul sesi bahasa Indonesia (Pekan 4-5 + Unified Account Fase 2)
 * Mendukung fungsi legacy `buatSesi`, `bacaSesi`, dan `hapusSesi`
 * yang didukung penuh oleh modul kriptografi JWT di `lib/session.ts`.
 */

export type Sesi = {
  id?: string;
  nama?: string;
  email: string;
  role?: string;
  isVerifiedStudent?: boolean;
  isAdmin?: boolean;
  academicStatus?: AcademicStatus;
  accountType?: UnifiedAccountType;
  kedaluwarsa?: number;
};

export async function buatSesi(email: string, role: string = "CLIENT"): Promise<void> {
  const normalizedRole =
    role === "ADMIN" || role === "STUDENT" || role === "CLIENT" ? role : "CLIENT";
  const user: SessionUser = {
    id: `usr-${Date.now().toString(36)}`,
    nama: email.split("@")[0],
    email,
    role: normalizedRole,
    isAdmin: normalizedRole === "ADMIN",
    isVerifiedStudent: normalizedRole === "STUDENT",
    academicStatus: "aktif",
  };
  await buatSession(user);
}

export async function bacaSesi(): Promise<Sesi | null> {
  const user = await bacaSession();
  if (!user) return null;
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    isVerifiedStudent: user.isVerifiedStudent,
    isAdmin: user.isAdmin,
    academicStatus: user.academicStatus,
    accountType: resolveAccountType(user),
    kedaluwarsa: Date.now() + 60 * 60 * 8 * 1000,
  };
}

export async function hapusSesi(): Promise<void> {
  await hapusSession();
}

export {
  buatSession,
  bacaSession,
  perbaruiSession,
  hapusSession,
  resolveAccountType,
  type SessionUser,
};
