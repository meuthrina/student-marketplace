import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";
import { problem } from "@/lib/api/problem";

export async function GET() {
  const p = await ambilSesi();
  if (!p) {
    return problem(401, "Unauthorized", {
      detail: "Autentikasi diperlukan.",
    });
  }

  if (!boleh(p, "pengguna:lihat")) {
    return problem(403, "Forbidden", {
      detail: "Anda tidak memiliki izin untuk melihat daftar pengguna.",
    });
  }

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return Response.json({ data: users });
  } catch {
    return problem(500, "Internal Server Error", {
      detail: "Terjadi kesalahan saat mengambil daftar pengguna.",
    });
  }
}
