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
import { DELETE, GET, PATCH } from "@/app/api/v1/projects/[id]/route";
import { GET as GET_BIDS } from "@/app/api/v1/projects/[id]/bids/route";
import { ambilSesi } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ADMIN } from "@/tests/data-uji";

const ID_TIDAK_ADA = "cm3x9tidakada000000000001";

const buatReq = (id: string, init?: RequestInit) =>
  new Request(`http://localhost/api/v1/projects/${id}`, init);

const buatReqBids = (id: string) =>
  new Request(`http://localhost/api/v1/projects/${id}/bids`);

const buatCtx = (id: string) => ({ params: Promise.resolve({ id }) });

const initPatch = (body: unknown): RequestInit => ({
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

let projectId = "";
let projectWithBidId = "";

beforeEach(async () => {
  if (!process.env.DATABASE_URL?.includes("studance_test")) {
    throw new Error("Bahaya: DATABASE_URL tidak mengarah ke studance_test!");
  }

  vi.mocked(ambilSesi).mockResolvedValue(ADMIN);

  await prisma.bid.deleteMany();
  await prisma.project.deleteMany();

  const proyekTanpaBid = await prisma.project.create({
    data: {
      title: "Landing Page Komunitas Kampus",
      category: "Web Development",
      description:
        "Data uji sintetis proyek tanpa penawaran untuk pengujian GET, PATCH, dan DELETE.",
      budget: 1500000,
      deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      isCampusOnly: false,
      campusName: null,
      skills: "Next.js, Tailwind CSS",
      status: "OPEN",
    },
  });
  projectId = proyekTanpaBid.id;

  const proyekDenganBid = await prisma.project.create({
    data: {
      title: "Aplikasi Presensi Geolocation Kampus",
      category: "Mobile Apps",
      description:
        "Data uji sintetis proyek yang sudah memiliki penawaran mahasiswa terkait.",
      budget: 4500000,
      deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
      isCampusOnly: true,
      campusName: "Universitas Pertamina",
      skills: "Flutter, REST API",
      status: "OPEN",
      bidsCount: 1,
      bids: {
        create: {
          studentId: "mhs-test-001",
          studentName: "Mahasiswa Uji Sintetis",
          studentEmail: "uji@student.universitaspertamina.ac.id",
          campusName: "Universitas Pertamina",
          bidAmount: 4200000,
          durationDays: 20,
          message:
            "Saya siap mengerjakan aplikasi presensi geolocation sesuai spesifikasi proyek.",
          portfolioUrl: "https://portfolio.example.test/mhs-test-001",
          status: "PENDING",
        },
      },
    },
  });
  projectWithBidId = proyekDenganBid.id;
});

describe("/api/v1/projects/{id}", () => {
  it("GET 200 untuk ID proyek yang ada", async () => {
    const res = await GET(buatReq(projectId), buatCtx(projectId));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.data.id).toBe(projectId);
  });

  it("GET 400 Problem Details untuk format ID tidak valid", async () => {
    const res = await GET(buatReq("abc"), buatCtx("abc"));
    expect(res.status).toBe(400);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
  });

  it("GET 404 Problem Details untuk ID valid yang tidak ditemukan", async () => {
    const res = await GET(buatReq(ID_TIDAK_ADA), buatCtx(ID_TIDAK_ADA));
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
  });

  it("PATCH 200 memperbarui proyek dan menandai cache projects basi", async () => {
    const res = await PATCH(
      buatReq(projectId, initPatch({ budget: 1750000 })),
      buatCtx(projectId)
    );
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.data.budget).toBe(1750000);
    expect(revalidateTag).toHaveBeenCalledWith("projects", "max");
  });

  it("PATCH 422 Problem Details untuk body kosong dan tidak memanggil revalidateTag", async () => {
    const res = await PATCH(
      buatReq(projectId, initPatch({})),
      buatCtx(projectId)
    );
    expect(res.status).toBe(422);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("DELETE 204 untuk proyek tanpa bid, menandai cache basi, lalu GET ulang 404", async () => {
    const resDel = await DELETE(
      buatReq(projectId, { method: "DELETE" }),
      buatCtx(projectId)
    );
    expect(resDel.status).toBe(204);
    expect(revalidateTag).toHaveBeenCalledWith("projects", "max");

    const resGet = await GET(buatReq(projectId), buatCtx(projectId));
    expect(resGet.status).toBe(404);
  });

  it("DELETE 404 untuk ID tidak ada dan tidak memanggil revalidateTag", async () => {
    const res = await DELETE(
      buatReq(ID_TIDAK_ADA, { method: "DELETE" }),
      buatCtx(ID_TIDAK_ADA)
    );
    expect(res.status).toBe(404);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("DELETE 409 Conflict untuk proyek yang masih memiliki bid terkait", async () => {
    const res = await DELETE(
      buatReq(projectWithBidId, { method: "DELETE" }),
      buatCtx(projectWithBidId)
    );
    expect(res.status).toBe(409);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/projects/{id}/bids", () => {
  it("GET 200 mengembalikan daftar bid milik proyek", async () => {
    const res = await GET_BIDS(
      buatReqBids(projectWithBidId),
      buatCtx(projectWithBidId)
    );
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data).toHaveLength(1);
    expect(body.data[0].projectId).toBe(projectWithBidId);
  });

  it("GET 404 Problem Details untuk ID proyek tidak ditemukan", async () => {
    const res = await GET_BIDS(
      buatReqBids(ID_TIDAK_ADA),
      buatCtx(ID_TIDAK_ADA)
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
  });
});
