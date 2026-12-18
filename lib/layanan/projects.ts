import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { cakupanProyek, type Pengguna } from "@/lib/otorisasi";
import type { Prisma } from "@/generated/prisma/client";
import type { Project, ProjectScope, ProjectStatus } from "@/types";

export type DaftarProyekPublikResult = {
  projects: Project[];
  diambilPada: string;
};

/**
 * Data bersama: daftar proyek publik berstatus OPEN yang sama untuk semua pengunjung.
 * Di-cache dengan Cache Components ("use cache") dan dibatalkan via tag "projects".
 */
export async function daftarProyekPublik(): Promise<DaftarProyekPublikResult> {
  "use cache";
  cacheLife("hours");
  cacheTag("projects");

  const dbProjects = await prisma.project.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "desc" },
    include: { bids: true },
  });

  const projects: Project[] = dbProjects.map((p) => {
    const parsedSkills = p.skills
      ? p.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    return {
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      budget: p.budget,
      deadline: p.deadline.toISOString(),
      scope: (p.isCampusOnly ? "CAMPUS_SPECIFIC" : "PUBLIC") as ProjectScope,
      targetCampus: p.campusName || undefined,
      clientId: p.id,
      clientName:
        p.isCampusOnly && p.campusName
          ? `${p.campusName} Lab/Faculty`
          : "Klien Terverifikasi",
      clientAvatar: "",
      skillTags: parsedSkills,
      status: (p.status as ProjectStatus) || "OPEN",
      createdAt: p.createdAt.toISOString(),
      isCampusOnly: p.isCampusOnly,
      skills: parsedSkills,
      bidsCount: p.bidsCount || p.bids.length,
    };
  });

  // Waktu pengambilan ikut tersimpan di dalam cache agar perilaku revalidasi dapat diamati
  return { projects, diambilPada: new Date().toISOString() };
}

/**
 * Mengambil daftar proyek milik pengguna (atau semua proyek untuk ADMIN).
 * Tidak di-cache karena bersifat per pengguna.
 */
export async function daftarProyekMilik(p: Pengguna) {
  return prisma.project.findMany({
    where: cakupanProyek(p),
    orderBy: { createdAt: "desc" },
    include: {
      bids: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

/**
 * Membuat proyek baru dengan pemilikId selalu diisi dari sesi pengguna.
 */
export async function buatProyekMilik(
  p: Pengguna,
  data: Omit<Prisma.ProjectUncheckedCreateInput, "pemilikId">
) {
  return prisma.project.create({
    data: {
      ...data,
      pemilikId: p.id,
    },
  });
}

/**
 * Memperbarui proyek hanya jika berada dalam cakupan kepemilikan pengguna.
 */
export async function ubahProyekMilik(
  p: Pengguna,
  id: string,
  data: Prisma.ProjectUpdateManyMutationInput
) {
  return prisma.project.updateMany({
    where: {
      id,
      ...cakupanProyek(p),
    },
    data,
  });
}

/**
 * Menghapus proyek hanya jika berada dalam cakupan kepemilikan pengguna.
 */
export async function hapusProyekMilik(p: Pengguna, id: string) {
  return prisma.project.deleteMany({
    where: {
      id,
      ...cakupanProyek(p),
    },
  });
}
