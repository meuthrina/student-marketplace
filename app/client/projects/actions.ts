"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { skemaProyek, formatZodErrors } from "@/lib/skema";
import { ambilSesi } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";
import {
  buatProyekMilik,
  ubahProyekMilik,
  hapusProyekMilik,
} from "@/lib/layanan/projects";
import { Prisma } from "@/generated/prisma/client";
import type { FormActionState, StatusForm } from "@/types/form";

export async function simpanProyek(
  _sebelumnya: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const p = await ambilSesi();
  if (!p) {
    return {
      success: false,
      pesan: "Silakan masuk terlebih dahulu untuk menerbitkan proyek.",
    };
  }

  if (!boleh(p, "project:buat")) {
    return {
      success: false,
      pesan: "Anda tidak memiliki izin untuk membuat proyek.",
    };
  }

  const mentah = Object.fromEntries(formData);
  const nilai: Record<string, string> = {};
  for (const [kunci, isi] of Object.entries(mentah)) {
    if (typeof isi === "string" && kunci !== "pemilikId") {
      nilai[kunci] = isi;
    }
  }

  if (mentah.eksklusifKampus && !mentah.isCampusOnly) {
    mentah.isCampusOnly = mentah.eksklusifKampus;
  }
  if (!mentah.campusName && (mentah.isCampusOnly === "on" || mentah.isCampusOnly === "true")) {
    mentah.campusName = "Universitas Pertamina";
  }

  const hasil = skemaProyek.safeParse(mentah);
  if (!hasil.success) {
    return {
      success: false,
      galat: formatZodErrors(hasil.error),
      pesan: "Periksa kembali isian formulir proyek.",
      nilai,
    };
  }

  try {
    await buatProyekMilik(p, {
      title: hasil.data.judul,
      category: hasil.data.kategori,
      description: hasil.data.deskripsi,
      budget: hasil.data.anggaran,
      deadline: new Date(hasil.data.tenggatWaktu),
      isCampusOnly: hasil.data.isCampusOnly,
      campusName: hasil.data.campusName || null,
      skills: hasil.data.keahlian || null,
      status: "OPEN",
      bidsCount: 0,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        return {
          success: false,
          pesan: "Judul atau nilai unik proyek sudah terdaftar pada basis data.",
          nilai,
        };
      }
      if (err.code === "P2003") {
        return {
          success: false,
          pesan: "Batasan integritas referensial data tidak terpenuhi.",
          nilai,
        };
      }
    }
    console.error("Gagal menambahkan proyek ke database:", err);
    return {
      success: false,
      pesan: "Gagal menyimpan proyek ke basis data.",
      nilai,
    };
  }

  revalidateTag("projects", "max");
  revalidatePath("/projects");
  revalidatePath("/cari-proyek");
  revalidatePath("/client/dashboard");
  revalidatePath("/proyek-saya");

  return {
    success: true,
    pesan: "Proyek berhasil diterbitkan secara persisten!",
  };
}

export async function ubahStatusProyek(
  id: string,
  statusBaru: string
): Promise<StatusForm> {
  const p = await ambilSesi();
  if (!p) {
    return {
      success: false,
      pesan: "Silakan masuk terlebih dahulu.",
    };
  }

  if (!boleh(p, "project:buat")) {
    return {
      success: false,
      pesan: "Anda tidak memiliki izin untuk mengubah proyek.",
    };
  }

  try {
    const res = await ubahProyekMilik(p, id, { status: statusBaru });
    if (res.count === 0) {
      return {
        success: false,
        pesan: "Proyek tidak ditemukan atau bukan milik Anda.",
      };
    }

    revalidateTag("projects", "max");
    revalidatePath("/projects");
    revalidatePath("/cari-proyek");
    revalidatePath("/proyek-saya");

    return {
      success: true,
      pesan: `Status proyek berhasil diubah menjadi ${statusBaru}.`,
    };
  } catch (err) {
    console.error("Gagal mengubah status proyek:", err);
    return {
      success: false,
      pesan: "Gagal mengubah status proyek.",
    };
  }
}

export async function hapusProyek(id: string): Promise<StatusForm> {
  const p = await ambilSesi();
  if (!p) {
    return {
      success: false,
      pesan: "Silakan masuk terlebih dahulu.",
    };
  }

  if (!boleh(p, "project:buat")) {
    return {
      success: false,
      pesan: "Anda tidak memiliki izin untuk menghapus proyek.",
    };
  }

  try {
    const res = await hapusProyekMilik(p, id);
    if (res.count === 0) {
      return {
        success: false,
        pesan: "Proyek tidak ditemukan atau bukan milik Anda.",
      };
    }

    revalidateTag("projects", "max");
    revalidatePath("/projects");
    revalidatePath("/cari-proyek");
    revalidatePath("/proyek-saya");

    return {
      success: true,
      pesan: "Proyek berhasil dihapus.",
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      return {
        success: false,
        pesan: "Proyek tidak dapat dihapus karena masih memiliki penawaran (bid) terkait.",
      };
    }
    console.error("Gagal menghapus proyek:", err);
    return {
      success: false,
      pesan: "Gagal menghapus proyek.",
    };
  }
}
