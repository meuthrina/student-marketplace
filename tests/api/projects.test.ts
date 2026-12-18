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

import { revalidateTag } from "next/cache";
import { GET, POST } from "@/app/api/v1/projects/route";
import { ambilSesi } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ADMIN } from "@/tests/data-uji";

const URL_PROJECTS = "http://localhost/api/v1/projects";

const kirimPost = (body: string) =>
  POST(
    new Request(URL_PROJECTS, {
      method: "POST",
      body,
      headers: { "Content-Type": "application/json" },
    })
  );

const tenggatMasaDepan = () =>
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

const payloadProyekBaru = () => ({
  title: "Pengembangan Portal Tugas Akhir Mahasiswa",
  category: "Web Development",
  description:
    "Membangun aplikasi web manajemen bimbingan tugas akhir berbasis Next.js App Router dan PostgreSQL.",
  budget: 2500000,
  deadline: tenggatMasaDepan(),
  isCampusOnly: true,
  campusName: "Universitas Pertamina",
  skills: "Next.js, TypeScript, PostgreSQL",
});

beforeEach(async () => {
  if (!process.env.DATABASE_URL?.includes("studance_test")) {
    throw new Error("Bahaya: DATABASE_URL tidak mengarah ke studance_test!");
  }

  vi.mocked(ambilSesi).mockResolvedValue(ADMIN);

  await prisma.bid.deleteMany();
  await prisma.project.deleteMany();

  await prisma.user.upsert({
    where: { id: ADMIN.id },
    update: { role: ADMIN.peran },
    create: {
      id: ADMIN.id,
      name: "Admin Uji",
      email: "uji-admin@contoh.test",
      role: ADMIN.peran,
    },
  });

  await prisma.project.createMany({
    data: [
      {
        title: "Sistem Informasi Inventaris Laboratorium",
        category: "Web Development",
        description:
          "Data uji sintetis untuk proyek pengembangan web sistem inventaris laboratorium kampus.",
        budget: 3500000,
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        isCampusOnly: true,
        campusName: "Universitas Pertamina",
        skills: "Next.js, Prisma, PostgreSQL",
        status: "OPEN",
      },
      {
        title: "Redesain Antarmuka Dashboard Energi",
        category: "UI/UX Design",
        description:
          "Data uji sintetis untuk perancangan UI/UX dashboard monitoring energi terbarukan.",
        budget: 2000000,
        deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
        isCampusOnly: false,
        campusName: null,
        skills: "Figma, Design System",
        status: "OPEN",
      },
    ],
  });
});

describe("GET dan POST /api/v1/projects", () => {
  it("GET 200 mengembalikan daftar proyek dan metadata paginasi", async () => {
    const res = await GET(new Request(URL_PROJECTS));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data).toHaveLength(2);
    expect(body.meta).toEqual({
      halaman: 1,
      batas: 10,
      total: 2,
    });
  });

  it("GET 200 menyaring daftar proyek berdasarkan query kategori", async () => {
    const res = await GET(
      new Request(`${URL_PROJECTS}?kategori=Web%20Development`)
    );
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0].category).toBe("Web Development");
    expect(body.meta.total).toBe(1);
  });

  it("GET 400 Problem Details bila parameter batas melebihi 50", async () => {
    const res = await GET(new Request(`${URL_PROJECTS}?batas=500`));
    expect(res.status).toBe(400);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
  });

  it("POST 201 mengembalikan header Location dan menandai cache projects basi", async () => {
    const res = await kirimPost(JSON.stringify(payloadProyekBaru()));
    expect(res.status).toBe(201);
    expect(res.headers.get("Location")).toMatch(
      /^\/api\/v1\/projects\/[a-z0-9]+$/
    );
    expect(revalidateTag).toHaveBeenCalledWith("projects", "max");
  });
});

describe("POST /api/v1/projects menolak masukan salah", () => {
  it.each([
    ["JSON rusak", "{rusak", 400],
    [
      "judul kosong atau terlalu pendek",
      JSON.stringify({ ...payloadProyekBaru(), title: "" }),
      422,
    ],
    [
      "kategori di luar pilihan valid",
      JSON.stringify({ ...payloadProyekBaru(), category: "Blockchain" }),
      422,
    ],
  ])("%s", async (_nama, body, status) => {
    const res = await kirimPost(body);
    expect(res.status).toBe(status);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
