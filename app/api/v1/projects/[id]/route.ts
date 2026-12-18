import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/dal";
import { cakupanProyek } from "@/lib/otorisasi";
import { catatKejadian } from "@/lib/log-keamanan";
import { skemaProjectUbah } from "@/lib/skema";
import { bacaId, bacaJson, galatValidasi, problem } from "@/lib/api/problem";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const id = await bacaId(context.params);
  if (!id) {
    return problem(400, "Bad Request", {
      detail: "Format ID proyek tidak valid.",
    });
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      return problem(404, "Not Found", {
        detail: "Proyek tidak ditemukan.",
        instance: `/api/v1/projects/${id}`,
      });
    }

    return Response.json({ data: project });
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat mengambil detail proyek.",
    });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const p = await ambilSesi();
  if (!p) {
    return problem(401, "Unauthorized", {
      detail: "Autentikasi diperlukan untuk memperbarui proyek.",
    });
  }

  const id = await bacaId(context.params);
  if (!id) {
    return problem(400, "Bad Request", {
      detail: "Format ID proyek tidak valid.",
    });
  }

  const json = await bacaJson(request);
  if (!json.ok) {
    return json.res;
  }

  const parsed = skemaProjectUbah.safeParse(json.data);
  if (!parsed.success) {
    return galatValidasi(parsed.error);
  }

  try {
    const res = await prisma.project.updateMany({
      where: {
        id,
        ...cakupanProyek(p),
      },
      data: parsed.data,
    });

    if (res.count === 0) {
      catatKejadian("akses_ditolak", {
        userId: p.id,
        projectId: id,
        rute: "PATCH /api/v1/projects/[id]",
      });
      return problem(404, "Not Found", {
        detail: "Proyek tidak ditemukan.",
        instance: `/api/v1/projects/${id}`,
      });
    }

    const project = await prisma.project.findUnique({
      where: { id },
    });

    revalidateTag("projects", "max");

    return Response.json({ data: project });
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat memperbarui proyek.",
    });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const p = await ambilSesi();
  if (!p) {
    return problem(401, "Unauthorized", {
      detail: "Autentikasi diperlukan untuk menghapus proyek.",
    });
  }

  const id = await bacaId(context.params);
  if (!id) {
    return problem(400, "Bad Request", {
      detail: "Format ID proyek tidak valid.",
    });
  }

  try {
    const existing = await prisma.project.findFirst({
      where: {
        id,
        ...cakupanProyek(p),
      },
      select: {
        id: true,
        _count: {
          select: { bids: true },
        },
      },
    });

    if (!existing) {
      return problem(404, "Not Found", {
        detail: "Proyek tidak ditemukan.",
        instance: `/api/v1/projects/${id}`,
      });
    }

    if (existing._count.bids > 0) {
      return problem(409, "Conflict", {
        detail: `Proyek tidak dapat dihapus karena masih memiliki ${existing._count.bids} penawaran (bid) terkait.`,
        instance: `/api/v1/projects/${id}`,
      });
    }

    await prisma.project.deleteMany({
      where: {
        id,
        ...cakupanProyek(p),
      },
    });

    revalidateTag("projects", "max");

    return new Response(null, { status: 204 });
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat menghapus proyek.",
    });
  }
}
