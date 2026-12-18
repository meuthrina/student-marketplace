import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

import { DELETE, PATCH } from "@/app/api/v1/projects/[id]/route";
import { GET as GET_PENGGUNA } from "@/app/api/v1/pengguna/route";
import { ambilSesi } from "@/lib/dal";
import type { Pengguna } from "@/lib/otorisasi";
import { A, ADMIN, B, buatDataUji, MHS } from "@/tests/data-uji";

let proyekId = "";

beforeEach(async () => {
  const proyek = await buatDataUji();
  proyekId = proyek.id;
});

describe("Kontrol Akses API v1: PATCH /api/v1/projects/{id}", () => {
  it.each<{ nama: string; sesi: Pengguna | null; status: number }>([
    { nama: "tanpa sesi -> 401", sesi: null, status: 401 },
    { nama: "pengguna lain / IDOR (B) -> 404", sesi: B, status: 404 },
    { nama: "mahasiswa bukan pemilik (MHS) -> 404", sesi: MHS, status: 404 },
    { nama: "pemilik (A) -> 200", sesi: A, status: 200 },
    { nama: "admin (ADMIN) -> 200", sesi: ADMIN, status: 200 },
  ])("$nama", async ({ sesi, status }) => {
    vi.mocked(ambilSesi).mockResolvedValue(sesi);

    const res = await PATCH(
      new Request(`http://localhost/api/v1/projects/${proyekId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Judul Diperbarui" }),
      }),
      { params: Promise.resolve({ id: proyekId }) }
    );

    expect(res.status).toBe(status);
  });
});

describe("Kontrol Akses API v1: DELETE /api/v1/projects/{id}", () => {
  it.each<{ nama: string; sesi: Pengguna | null; status: number }>([
    { nama: "tanpa sesi -> 401", sesi: null, status: 401 },
    { nama: "pengguna lain / IDOR (B) -> 404", sesi: B, status: 404 },
    { nama: "pemilik (A) -> 204", sesi: A, status: 204 },
    { nama: "admin (ADMIN) -> 204", sesi: ADMIN, status: 204 },
  ])("$nama", async ({ sesi, status }) => {
    vi.mocked(ambilSesi).mockResolvedValue(sesi);

    const res = await DELETE(
      new Request(`http://localhost/api/v1/projects/${proyekId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: proyekId }) }
    );

    expect(res.status).toBe(status);
  });
});

describe("Kontrol Akses API v1: GET /api/v1/pengguna", () => {
  it.each<{ nama: string; sesi: Pengguna | null; status: number }>([
    { nama: "tanpa sesi -> 401", sesi: null, status: 401 },
    { nama: "PENGGUNA (A) -> 403", sesi: A, status: 403 },
    { nama: "MAHASISWA (MHS) -> 403", sesi: MHS, status: 403 },
    { nama: "ADMIN (ADMIN) -> 200", sesi: ADMIN, status: 200 },
  ])("$nama", async ({ sesi, status }) => {
    vi.mocked(ambilSesi).mockResolvedValue(sesi);

    const res = await GET_PENGGUNA();

    expect(res.status).toBe(status);
  });
});
