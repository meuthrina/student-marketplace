/**
 * Pengujian unit untuk validasi environment fail-fast (`lib/env.ts`) dan
 * proteksi CSRF Same-Origin (`lib/api/origin.ts`).
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { describe, it, expect, vi, afterEach } from "vitest";

// Bypass penanda runtime server-only saat dijalankan di Vitest
vi.mock("server-only", () => ({}));

import { getServerEnv } from "@/lib/env";
import { validateSameOrigin } from "@/lib/api/origin";

describe("Proteksi CSRF Same-Origin (lib/api/origin.ts)", () => {
  // Kasus 1: Sec-Fetch-Site cross-site wajib ditolak 403 RFC 9457
  it("menolak permintaan dengan header Sec-Fetch-Site: cross-site (403 RFC 9457)", async () => {
    const req = new Request("http://localhost:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "sec-fetch-site": "cross-site",
      },
    });

    const res = validateSameOrigin(req);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(403);
    expect(res?.headers.get("content-type")).toContain("application/problem+json");
    const body = (await res?.json()) as { title?: string };
    expect(body.title).toBe("Asal permintaan tidak diizinkan");
  });

  // Kasus 2: Origin berbeda dengan Host wajib ditolak 403
  it("menolak Origin lintas situs ketika tidak cocok dengan Host (403)", () => {
    const req = new Request("http://localhost:3000/api/v1/proyek", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://jahat.example",
      },
    });

    const res = validateSameOrigin(req);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(403);
  });

  // Kasus 3: Mendukung X-Forwarded-Host di belakang reverse proxy
  it("memvalidasi Origin terhadap nilai pertama X-Forwarded-Host", () => {
    const validReq = new Request("http://internal:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        "x-forwarded-host": "studance.example, proxy.internal",
        origin: "https://studance.example",
      },
    });
    expect(validateSameOrigin(validReq)).toBeNull();

    const invalidReq = new Request("http://internal:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        "x-forwarded-host": "studance.example, proxy.internal",
        origin: "https://attacker.example",
      },
    });
    expect(validateSameOrigin(invalidReq)?.status).toBe(403);
  });

  // Kasus 4: Authorization: Bearer melewati cek CSRF cookie
  it("melewati pemeriksaan CSRF ketika permintaan membawa Authorization: Bearer", () => {
    const req = new Request("http://localhost:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://klien-eksternal.example",
        "sec-fetch-site": "cross-site",
        authorization: "Bearer token_uji_123",
      },
    });

    expect(validateSameOrigin(req)).toBeNull();
  });

  // Kasus 5: Klien CLI/internal tanpa Origin tetap diizinkan
  it("mengizinkan permintaan non-browser tanpa header Origin", () => {
    const req = new Request("http://localhost:3000/api/v1/jasa", {
      method: "POST",
      headers: {
        host: "localhost:3000",
      },
    });

    expect(validateSameOrigin(req)).toBeNull();
  });
});

describe("Validasi Environment Server (lib/env.ts)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Kasus 1: Environment valid lolos dan mengisi default EMAIL_PROVIDER='disabled'
  it("mengembalikan konfigurasi tervalidasi saat DATABASE_URL dan BETTER_AUTH_SECRET valid", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:5433/studance_test");
    vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));
    vi.stubEnv("EMAIL_API_KEY", "");

    const env = getServerEnv();
    expect(env.DATABASE_URL).toContain("postgresql://");
    expect(env.BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(env.EMAIL_PROVIDER).toBe("disabled");
  });

  // Kasus 2: DATABASE_URL rusak wajib melempar galat fail-fast
  it("gagal cepat jika DATABASE_URL tidak valid", () => {
    vi.stubEnv("DATABASE_URL", "bukan-url-valid");
    vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));

    expect(() => getServerEnv()).toThrow(/DATABASE_URL/);
  });

  // Kasus 3: BETTER_AUTH_SECRET terlalu pendek wajib melempar galat fail-fast
  it("gagal cepat jika BETTER_AUTH_SECRET kurang dari 32 karakter", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:5433/studance_test");
    vi.stubEnv("BETTER_AUTH_SECRET", "terlalu-pendek");
    vi.stubEnv("AUTH_SECRET", "");

    expect(() => getServerEnv()).toThrow(/BETTER_AUTH_SECRET/);
  });
});
