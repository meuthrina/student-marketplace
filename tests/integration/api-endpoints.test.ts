/**
 * Pengujian integrasi Route Handlers `/api/v1/**` (normal, galat RFC 9457, dan
 * proteksi CSRF Same-Origin) untuk memastikan kontrak API konsisten tanpa
 * membocorkan stack trace ke publik.
 * Acuan: docs/api/openapi.yaml, docs/arsitektur.md & docs/keamanan.md
 */

import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

// Bypass penanda runtime server-only saat dieksekusi di Vitest
vi.mock("server-only", () => ({}));

import { GET as getJasa, POST as postJasa } from "@/app/api/v1/jasa/route";
import { GET as getJasaById } from "@/app/api/v1/jasa/[id]/route";
import { GET as getProyek, POST as postProyek } from "@/app/api/v1/proyek/route";
import { GET as getDompet } from "@/app/api/v1/dompet/route";
import { GET as getPortfolioKeys } from "@/app/api/v1/portofolio/keys/route";

// Memastikan respons error selalu mematuhi format RFC 9457 tanpa stack trace
async function expectRfc9457Error(res: Response, expectedStatus: number) {
  expect(res.status).toBe(expectedStatus);
  expect(res.headers.get("content-type")).toContain("application/problem+json");
  const body = (await res.json()) as Record<string, unknown>;
  expect(body.status).toBe(expectedStatus);
  expect(typeof body.title).toBe("string");
  expect(body.stack).toBeUndefined();
}

describe("Integrasi Route Handlers /api/v1/** (Normal, Galat RFC 9457 & CSRF)", () => {
  // 1. GET /api/v1/jasa -> 200 dengan struktur list & metadata paginasi
  it("GET /api/v1/jasa mengembalikan 200 beserta struktur data dan meta paginasi", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/jasa?page=1&limit=5");
    const res = await getJasa(req);

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: unknown[];
      meta: { page: number; limit: number; totalItems: number; totalPages: number };
    };
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta.page).toBe(1);
    expect(body.meta.limit).toBe(5);
    expect(typeof body.meta.totalItems).toBe("number");
  });

  // 2. POST /api/v1/jasa -> CSRF 403, JSON rusak 400, tanpa sesi 401
  it("POST /api/v1/jasa menolak Origin lintas situs (403), JSON rusak (400), dan tanpa sesi (401)", async () => {
    const csrfReq = new NextRequest("http://localhost:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://jahat.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Uji CSRF" }),
    });
    await expectRfc9457Error(await postJasa(csrfReq), 403);

    const badJsonReq = new NextRequest("http://localhost:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "content-type": "application/json",
      },
      body: "{bukan-json",
    });
    await expectRfc9457Error(await postJasa(badJsonReq), 400);

    const unauthReq = new NextRequest("http://localhost:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Jasa Uji Tanpa Sesi" }),
    });
    await expectRfc9457Error(await postJasa(unauthReq), 401);
  });

  // 3. GET /api/v1/jasa/[id] -> 404 RFC 9457 untuk ID yang tidak ada
  it("GET /api/v1/jasa/[id] mengembalikan 404 RFC 9457 jika layanan tidak ditemukan", async () => {
    const idTidakAda = "00000000-0000-4000-8000-000000000000";
    const req = new NextRequest(`http://localhost:3000/api/v1/jasa/${idTidakAda}`);
    const res = await getJasaById(req, {
      params: Promise.resolve({ id: idTidakAda }),
    });
    await expectRfc9457Error(res, 404);
  });

  // 4. GET /api/v1/proyek -> 200
  it("GET /api/v1/proyek mengembalikan 200 beserta daftar proyek", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/proyek");
    const res = await getProyek(req);

    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: unknown[] };
    expect(Array.isArray(body.data)).toBe(true);
  });

  // 5. POST /api/v1/proyek -> Sec-Fetch-Site cross-site 403 & tanpa sesi 401
  it("POST /api/v1/proyek menolak Sec-Fetch-Site cross-site (403) dan tanpa sesi (401)", async () => {
    const csrfReq = new NextRequest("http://localhost:3000/api/v1/proyek", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "sec-fetch-site": "cross-site",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Proyek CSRF" }),
    });
    await expectRfc9457Error(await postProyek(csrfReq), 403);

    const unauthReq = new NextRequest("http://localhost:3000/api/v1/proyek", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Proyek Tanpa Sesi" }),
    });
    await expectRfc9457Error(await postProyek(unauthReq), 401);
  });

  // 6. GET /api/v1/dompet -> 401 RFC 9457 tanpa sesi
  it("GET /api/v1/dompet mengembalikan 401 RFC 9457 jika tidak terautentikasi", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/dompet");
    await expectRfc9457Error(await getDompet(req), 401);
  });

  // 7. GET /api/v1/portofolio/keys -> 200 dengan header Cache-Control publik
  it("GET /api/v1/portofolio/keys mengembalikan 200 dengan header Cache-Control", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/portofolio/keys");
    const res = await getPortfolioKeys(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("max-age=60");
    const body = (await res.json()) as {
      data: { issuer: string; keys: unknown[] };
    };
    expect(body.data.issuer).toBe("Studance Platform");
    expect(Array.isArray(body.data.keys)).toBe(true);
  });
});
