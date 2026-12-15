"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { skemaLogin, skemaRegister, formatZodErrors } from "@/lib/skema";
import {
  bacaSession,
  buatSession,
  perbaruiSession,
  hapusSession,
  type SessionUser,
} from "@/lib/session";
import { cariPengguna, tambahPengguna, emailPenggunaSudahAda } from "@/lib/data";
import type { FormActionState } from "@/types/form";
import type { AcademicStatus } from "@/types";

const DEMO_ACCOUNTS: Record<
  string,
  { passwords: string[]; session: SessionUser }
> = {
  "user@gmail.com": {
    passwords: ["User1234!", "KlienPertamina2026!"],
    session: {
      id: "usr-umum",
      nama: "Raka Pratama",
      email: "user@gmail.com",
      role: "CLIENT",
      isVerifiedStudent: false,
      isAdmin: false,
      academicStatus: "aktif",
    },
  },
  "alya.putri@student.universitaspertamina.ac.id": {
    passwords: ["Mahasiswa123!", "Nadia2026!"],
    session: {
      id: "usr-mhs",
      nama: "Alya Putri Rahmawati",
      email: "alya.putri@student.universitaspertamina.ac.id",
      role: "STUDENT",
      campusName: "Universitas Pertamina",
      major: "Ilmu Komputer",
      nim: "105224018",
      isVerifiedStudent: true,
      isAdmin: false,
      academicStatus: "aktif",
    },
  },
  "admin@studance.id": {
    passwords: ["Admin123!", "StudanceAdmin2026!"],
    session: {
      id: "usr-admin",
      nama: "Admin Studance",
      email: "admin@studance.id",
      role: "ADMIN",
      campusName: "Studance HQ",
      major: "Trust & Safety",
      nim: "ADM-001",
      isVerifiedStudent: false,
      isAdmin: true,
      academicStatus: "aktif",
    },
  },
};

/**
 * Membaca sesi pengguna saat ini dari Server Component / Client Context hydrator
 */
export async function getSessionAction(): Promise<SessionUser | null> {
  return await bacaSession();
}

/**
 * Mengubah status akademik Mahasiswa Terverifikasi (Aktif / Sibuk) pada sesi server
 */
export async function toggleAcademicStatusAction(): Promise<{
  success: boolean;
  academicStatus?: AcademicStatus;
}> {
  const sesi = await bacaSession();
  if (!sesi || !sesi.isVerifiedStudent) {
    return { success: false };
  }

  const nextStatus: AcademicStatus =
    sesi.academicStatus === "sibuk" ? "aktif" : "sibuk";

  await perbaruiSession({ academicStatus: nextStatus });
  revalidatePath("/", "layout");
  return { success: true, academicStatus: nextStatus };
}

/**
 * Login cepat akun demo (HANYA aktif pada mode development / testing)
 */
export async function demoQuickLoginAction(
  accountKey: "user" | "mahasiswa" | "admin"
): Promise<{ success: boolean; message?: string }> {
  const isDevOrTest =
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS === "true";

  if (!isDevOrTest) {
    return {
      success: false,
      message: "Akses cepat akun demo dinonaktifkan pada mode produksi.",
    };
  }

  const mapKey: Record<"user" | "mahasiswa" | "admin", string> = {
    user: "user@gmail.com",
    mahasiswa: "alya.putri@student.universitaspertamina.ac.id",
    admin: "admin@studance.id",
  };

  const entry = DEMO_ACCOUNTS[mapKey[accountKey]];
  if (!entry) {
    return { success: false, message: "Akun demo tidak ditemukan." };
  }

  await buatSession(entry.session);
  redirect("/beranda");
}

/**
 * Server Action: Autentikasi Masuk (Login)
 * Memvalidasi bentuk via Zod 4 (`skemaLogin`), mencocokkan kredensial akun,
 * menerbitkan cookie sesi server HttpOnly bertanda tangan (HS256), dan mengalihkan pengguna.
 */
export async function loginAction(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const mentah = Object.fromEntries(formData);
  const nilai: Record<string, string> = {
    email: String(mentah.email ?? ""),
  };

  // 1. Validasi Bentuk Sintaksis via Zod 4 (lib/skema.ts tidak diubah)
  const hasil = skemaLogin.safeParse(mentah);
  if (!hasil.success) {
    return {
      success: false,
      galat: formatZodErrors(hasil.error),
      pesan: "Periksa kembali format isian email dan kata sandi Anda.",
      nilai,
    };
  }

  // 2. Verifikasi Kredensial Pengguna (Unified Demo Accounts + Praktikum Legacy Accounts)
  const inputEmail = hasil.data.email.trim().toLowerCase();
  const inputPassword = hasil.data.password;

  const isDevOrTest =
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS === "true";

  const unifiedDemo = isDevOrTest ? DEMO_ACCOUNTS[inputEmail] : undefined;
  if (unifiedDemo && unifiedDemo.passwords.includes(inputPassword)) {
    await buatSession(unifiedDemo.session);
    redirect("/beranda");
  }

  // Akun Demo Klien Legacy: klien@pertamina.ac.id / KlienPertamina2026!
  const demoClientEmail = (process.env.DEMO_EMAIL || "klien@pertamina.ac.id")
    .trim()
    .toLowerCase();
  const demoClientPassword =
    process.env.DEMO_KATA_SANDI || "KlienPertamina2026!";

  // Akun Demo Mahasiswa Legacy: nadia.putri@student.universitaspertamina.ac.id / Nadia2026!
  const demoStudentEmail = "nadia.putri@student.universitaspertamina.ac.id";
  const demoStudentPassword = "Nadia2026!";

  const isDemoClient =
    inputEmail === demoClientEmail && inputPassword === demoClientPassword;

  const isDemoStudent =
    inputEmail === demoStudentEmail && inputPassword === demoStudentPassword;

  const isGeneralStudentDemo =
    inputEmail.endsWith("universitaspertamina.ac.id") &&
    (inputPassword === "MahasiswaPertamina2026!" ||
      inputPassword === demoClientPassword);

  const existingUser = cariPengguna(inputEmail);

  if (
    !isDemoClient &&
    !isDemoStudent &&
    !isGeneralStudentDemo &&
    !existingUser
  ) {
    return {
      success: false,
      pesan: "Kombinasi email atau kata sandi tidak valid.",
      nilai,
    };
  }

  // 3. Penerbitan Sesi Server Terotentikasi & Bertanda Tangan (JWT HS256)
  const isAdmin = Boolean(existingUser?.isAdmin || inputEmail === "admin@studance.id");
  const isVerified =
    !isAdmin &&
    !isDemoClient &&
    (existingUser?.isVerifiedStudent ??
      inputEmail.endsWith(".ac.id"));

  const role: SessionUser["role"] = isAdmin
    ? "ADMIN"
    : isVerified
    ? "STUDENT"
    : "CLIENT";

  await buatSession({
    id: existingUser?.id || `usr-${Date.now().toString(36)}`,
    nama: existingUser?.name || inputEmail.split("@")[0],
    email: inputEmail,
    role,
    campusName:
      existingUser?.campusName ||
      (isVerified ? "Universitas Pertamina" : undefined),
    major: existingUser?.major,
    nim: existingUser?.studentId,
    isVerifiedStudent: isVerified,
    isAdmin,
    academicStatus: existingUser?.academicStatus || "aktif",
  });

  // 4. Pengalihan Pengguna Terpadu (Wajib di luar try-catch)
  redirect("/beranda");
}

/**
 * Server Action: Pendaftaran Akun Baru (Register)
 * Semua akun baru dimulai sebagai Unified User (dan jika mendaftar dengan .ac.id diarahkan ke verifikasi mahasiswa).
 */
export async function registerAction(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const mentah = Object.fromEntries(formData);
  const nilai: Record<string, string> = {
    fullName: String(mentah.fullName ?? ""),
    email: String(mentah.email ?? ""),
  };

  // 1. Validasi Bentuk Sintaksis via Zod 4
  const hasil = skemaRegister.safeParse(mentah);
  if (!hasil.success) {
    return {
      success: false,
      galat: formatZodErrors(hasil.error),
      pesan: "Periksa kembali kelengkapan formulir pendaftaran.",
      nilai,
    };
  }

  // 2. Validasi Semantik: Cek Keunikan Email
  if (emailPenggunaSudahAda(hasil.data.email)) {
    return {
      success: false,
      galat: {
        email: [
          "Email ini sudah terdaftar. Silakan gunakan email lain atau masuk.",
        ],
      },
      pesan: "Email sudah digunakan oleh akun lain.",
      nilai,
    };
  }

  // 3. Mutasi Data: Simpan Pengguna Baru
  const userBaru = tambahPengguna(hasil.data);

  // 4. Penerbitan Sesi Terotentikasi (JWT HS256)
  await buatSession({
    id: userBaru.id,
    nama: userBaru.name,
    email: userBaru.email,
    role: userBaru.activeRole,
    campusName: userBaru.campusName,
    isVerifiedStudent: false,
    isAdmin: false,
    academicStatus: "aktif",
  });

  // 5. Pengalihan Berdasarkan Domain (Wajib di luar try-catch)
  if (userBaru.email.toLowerCase().endsWith(".ac.id")) {
    redirect("/verifikasi-mahasiswa");
  } else {
    redirect("/beranda");
  }
}

/**
 * Server Action: Keluar dari Sesi (Logout)
 */
export async function logoutAction(): Promise<void> {
  await hapusSession();
  redirect("/beranda");
}
