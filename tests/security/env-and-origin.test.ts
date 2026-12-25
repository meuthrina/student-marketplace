/**
 * Pengujian unit untuk validasi environment fail-fast (`lib/env.ts`) dan
 * proteksi CSRF Same-Origin (`lib/api/origin.ts`).
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

  // Kasus 4: Prioritas 1 membaca nilai secret dari berkas *_FILE dan melakukan trim
  it("memprioritaskan pembacaan secret dari berkas *_FILE dibandingkan process.env", () => {
    // Buat direktori sementara terisolasi di os.tmpdir() untuk berkas secret uji
    const tempDir = mkdtempSync(join(tmpdir(), "studance-env-secret-"));
    try {
      // Path berkas secret sementara untuk DATABASE_URL dan BETTER_AUTH_SECRET
      const dbUrlFile = join(tempDir, "database_url");
      const authSecretFile = join(tempDir, "better_auth_secret");
      const masterKeyFile = join(tempDir, "studance_master_key");

      // Tulis nilai uji dengan spasi/newline di ujung untuk memverifikasi proses trim
      writeFileSync(dbUrlFile, "postgresql://secret:pass@db:5432/studance_prod\n", "utf8");
      writeFileSync(authSecretFile, `${"s".repeat(40)}  \n`, "utf8");
      writeFileSync(masterKeyFile, "deadbeef-master-key-test\n", "utf8");

      // Stub *_FILE agar mengalahkan nilai fallback process.env
      vi.stubEnv("DATABASE_URL", "postgresql://fallback:fallback@localhost:5433/fallback");
      vi.stubEnv("DATABASE_URL_FILE", dbUrlFile);
      vi.stubEnv("BETTER_AUTH_SECRET", "pendek");
      vi.stubEnv("BETTER_AUTH_SECRET_FILE", authSecretFile);
      vi.stubEnv("STUDANCE_MASTER_KEY", "fallback-master-key");
      vi.stubEnv("STUDANCE_MASTER_KEY_FILE", masterKeyFile);

      // Verifikasi seluruh nilai berasal dari berkas secret dan telah di-trim
      const env = getServerEnv();
      expect(env.DATABASE_URL).toBe("postgresql://secret:pass@db:5432/studance_prod");
      expect(env.BETTER_AUTH_SECRET).toBe("s".repeat(40));
      expect(env.STUDANCE_MASTER_KEY).toBe("deadbeef-master-key-test");
    } finally {
      // Bersihkan direktori sementara setelah pengujian selesai
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
