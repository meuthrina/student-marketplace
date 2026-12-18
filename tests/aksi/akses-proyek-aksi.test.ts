import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

import { hapusProyek } from "@/app/client/projects/actions";
import { ambilSesi } from "@/lib/dal";
import type { Pengguna } from "@/lib/otorisasi";
import { prisma } from "@/lib/prisma";
import { A, B, buatDataUji } from "@/tests/data-uji";

let proyekId = "";

beforeEach(async () => {
  const proyek = await buatDataUji();
  proyekId = proyek.id;
});

describe("Kontrol Akses Server Action: hapusProyek", () => {
  it.each<{
    nama: string;
    sesi: Pengguna | null;
    sukses: boolean;
    sisaBaris: number;
  }>([
    {
      nama: "tanpa sesi (null) -> ditolak & jumlah baris tetap 1",
      sesi: null,
      sukses: false,
      sisaBaris: 1,
    },
    {
      nama: "pengguna lain / IDOR (B) -> ditolak & jumlah baris tetap 1",
      sesi: B,
      sukses: false,
      sisaBaris: 1,
    },
    {
      nama: "pemilik (A) -> berhasil & jumlah baris menjadi 0",
      sesi: A,
      sukses: true,
      sisaBaris: 0,
    },
  ])("$nama", async ({ sesi, sukses, sisaBaris }) => {
    vi.mocked(ambilSesi).mockResolvedValue(sesi);

    const hasil = await hapusProyek(proyekId);
    expect(hasil.success).toBe(sukses);

    const jumlah = await prisma.project.count();
    expect(jumlah).toBe(sisaBaris);
  });
});
