import { revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";
import { skemaKueriProject, skemaProjectBaru } from "@/lib/skema";
import { bacaJson, galatValidasi, problem } from "@/lib/api/problem";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const qRaw = searchParams.get("q");
  if (qRaw) {
    const parsedQ = z.string().trim().max(50).safeParse(qRaw);
    if (!parsedQ.success) {
      return problem(400, "Bad Request", {
        detail: "Parameter pencarian q maksimal 50 karakter.",
      });
    }
    const rows = await prisma.project.findMany({
      where: {
        status: "OPEN",
        title: { contains: parsedQ.data, mode: "insensitive" },
      },
      select: { id: true, title: true, category: true, status: true, budget: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return Response.json({ data: rows });
  }

  const parsed = skemaKueriProject.safeParse({
    halaman: searchParams.get("halaman") ?? undefined,
    batas: searchParams.get("batas") ?? undefined,
    kategori: searchParams.get("kategori") ?? undefined,
  });

  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return problem(400, "Bad Request", {
      detail: "Parameter kueri tidak valid.",
      errors: flattened.fieldErrors,
    });
  }

  const { halaman, batas, kategori } = parsed.data;
  const where = kategori ? { category: kategori } : undefined;

  try {
    const [data, total] = await prisma.$transaction([
      prisma.project.findMany({
        where,
        skip: (halaman - 1) * batas,
        take: batas,
        orderBy: { createdAt: "desc" },
      }),
      prisma.project.count({ where }),
    ]);

    return Response.json({
      data,
      meta: {
        halaman,
        batas,
        total,
      },
    });
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat mengambil daftar proyek.",
    });
  }
}

export async function POST(request: Request) {
  const p = await ambilSesi();
  if (!p) {
    return problem(401, "Unauthorized", {
      detail: "Autentikasi diperlukan untuk membuat proyek.",
    });
  }

  if (!boleh(p, "project:buat")) {
    return problem(403, "Forbidden", {
      detail: "Anda tidak memiliki izin untuk membuat proyek.",
    });
  }

  const json = await bacaJson(request);
  if (!json.ok) {
    return json.res;
  }

  const parsed = skemaProjectBaru.safeParse(json.data);
  if (!parsed.success) {
    return galatValidasi(parsed.error);
  }

  try {
    const project = await prisma.project.create({
      data: {
        ...parsed.data,
        pemilikId: p.id,
      },
    });

    revalidateTag("projects", "max");

    return Response.json(
      { data: project },
      {
        status: 201,
        headers: {
          Location: `/api/v1/projects/${project.id}`,
        },
      }
    );
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat menyimpan proyek baru.",
    });
  }
}
