import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: {
      updateMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import { PATCH } from "@/app/api/v1/projects/[id]/route";
import { ambilSesi } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const idUji = "seed-proj-001";

function buatRequest(body: Record<string, unknown>) {
  return new Request(`http://localhost:3000/api/v1/projects/${idUji}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function buatContext(id = idUji) {
  return { params: Promise.resolve({ id }) };
}

describe("PATCH /api/v1/projects/[id] - Proteksi A01 IDOR", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mengembalikan 401 jika tidak ada sesi", async () => {
    vi.mocked(ambilSesi).mockResolvedValueOnce(null);

    const res = await PATCH(
      buatRequest({ title: "Judul Baru Proyek" }),
      buatContext()
    );

    expect(res.status).toBe(401);
  });

  it("mengembalikan 404 jika pengguna lain (mhs@contoh.test) mencoba mengubah proyek milik a@contoh.test (IDOR)", async () => {
    vi.mocked(ambilSesi).mockResolvedValueOnce({
      id: "u-mhs",
      peran: "MAHASISWA",
    });
    vi.mocked(prisma.project.updateMany).mockResolvedValueOnce({ count: 0 });

    const res = await PATCH(
      buatRequest({ title: "Judul Diubah Mahasiswa" }),
      buatContext()
    );

    expect(res.status).toBe(404);
    expect(prisma.project.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: idUji,
          pemilikId: "u-mhs",
        }),
      })
    );
  });

  it("mengembalikan 200 jika pemilik sah mengubah proyek miliknya", async () => {
    vi.mocked(ambilSesi).mockResolvedValueOnce({
      id: "u-a",
      peran: "PENGGUNA",
    });
    vi.mocked(prisma.project.updateMany).mockResolvedValueOnce({ count: 1 });
    vi.mocked(prisma.project.findUnique).mockResolvedValueOnce({
      id: idUji,
      title: "Judul Sah Diperbarui",
      pemilikId: "u-a",
    } as never);

    const res = await PATCH(
      buatRequest({ title: "Judul Sah Diperbarui" }),
      buatContext()
    );

    expect(res.status).toBe(200);
  });
});
