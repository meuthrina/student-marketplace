import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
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
