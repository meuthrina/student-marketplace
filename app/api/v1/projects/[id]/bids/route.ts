import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/dal";
import { cakupanProyek } from "@/lib/otorisasi";
import { bacaId, problem } from "@/lib/api/problem";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const p = await ambilSesi();
  if (!p) {
    return problem(401, "Unauthorized", {
      detail: "Autentikasi diperlukan untuk melihat penawaran proyek.",
    });
  }

  const id = await bacaId(context.params);
  if (!id) {
    return problem(400, "Bad Request", {
      detail: "Format ID proyek tidak valid.",
    });
  }

  try {
    const project = await prisma.project.findFirst({
      where: {
        id,
        ...cakupanProyek(p),
      },
      select: {
        id: true,
        bids: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!project) {
      return problem(404, "Not Found", {
        detail: "Proyek tidak ditemukan.",
        instance: `/api/v1/projects/${id}/bids`,
      });
    }

    return Response.json({ data: project.bids });
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat mengambil daftar penawaran proyek.",
    });
  }
}
