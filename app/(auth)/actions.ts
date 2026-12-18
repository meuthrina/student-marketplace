"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { skemaLogin, skemaRegister, formatZodErrors } from "@/lib/skema";
import {
  bacaSession,
  buatSession,
  perbaruiSession,
  type SessionUser,
} from "@/lib/session";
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

export async function getSessionAction(): Promise<SessionUser | null> {
  return await bacaSession();
}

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
  revalidatePath("/", "layout");
  return { success: true };
}

export async function loginAction(
  _sebelumnya: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const mentah = Object.fromEntries(formData);
  const nilai: Record<string, string> = {};
  for (const [kunci, isi] of Object.entries(mentah)) {
    if (typeof isi === "string" && kunci !== "password") {
      nilai[kunci] = isi;
    }
  }

  const parsed = skemaLogin.safeParse(mentah);
  if (!parsed.success) {
    return {
      success: false,
      galat: formatZodErrors(parsed.error),
      pesan: "Periksa kembali email dan kata sandi Anda.",
      nilai,
    };
  }

  try {
    await auth.api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: await headers(),
    });
  } catch {
    return {
      success: false,
      pesan: "Email atau kata sandi salah.",
      nilai,
    };
  }

  revalidatePath("/", "layout");
  redirect("/proyek-saya");
}

export async function registerAction(
  _sebelumnya: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const mentah = Object.fromEntries(formData);
  const nilai: Record<string, string> = {};
  for (const [kunci, isi] of Object.entries(mentah)) {
    if (
      typeof isi === "string" &&
      kunci !== "password" &&
      kunci !== "confirmPassword" &&
      kunci !== "role"
    ) {
      nilai[kunci] = isi;
    }
  }

  const parsed = skemaRegister.safeParse(mentah);
  if (!parsed.success) {
    return {
      success: false,
      galat: formatZodErrors(parsed.error),
      pesan: "Periksa kembali isian formulir pendaftaran.",
      nilai,
    };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: parsed.data.fullName,
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: await headers(),
    });
  } catch {
    return {
      success: false,
      pesan: "Pendaftaran gagal. Pastikan email belum terdaftar dan data valid.",
      nilai,
    };
  }

  revalidatePath("/", "layout");
  redirect("/proyek-saya");
}

export async function logoutAction(): Promise<void> {
  try {
    await auth.api.signOut({
      headers: await headers(),
    });
  } catch {
    // Tetap lanjutkan pengalihan ke halaman masuk
  }

  revalidatePath("/", "layout");
  redirect("/masuk");
}
