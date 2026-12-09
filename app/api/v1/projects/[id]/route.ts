import { revalidateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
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
    const project = await prisma.project.update({
      where: { id },
      data: parsed.data,
    });

    revalidateTag("projects", "max");

    return Response.json({ data: project });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return problem(404, "Not Found", {
        detail: "Proyek tidak ditemukan.",
        instance: `/api/v1/projects/${id}`,
      });
    }

    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat memperbarui proyek.",
    });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const id = await bacaId(context.params);
  if (!id) {
    return problem(400, "Bad Request", {
      detail: "Format ID proyek tidak valid.",
    });
  }

  try {
    const bidCount = await prisma.bid.count({
      where: { projectId: id },
    });

    if (bidCount > 0) {
      return problem(409, "Conflict", {
        detail: `Proyek tidak dapat dihapus karena masih memiliki ${bidCount} penawaran (bid) terkait.`,
        instance: `/api/v1/projects/${id}`,
      });
    }

    await prisma.project.delete({
      where: { id },
    });

    revalidateTag("projects", "max");

    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return problem(404, "Not Found", {
        detail: "Proyek tidak ditemukan.",
        instance: `/api/v1/projects/${id}`,
      });
    }

    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat menghapus proyek.",
    });
  }
}
