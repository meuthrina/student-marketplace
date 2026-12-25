/**
 * Pengujian unit murni (environment Node) untuk helper pesan galat klien
 * `lib/api/client-error.ts` guna memastikan pemetaan RFC 9457 konsisten
 * pada seluruh status HTTP utama tanpa membocorkan detail teknis server.
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { describe, it, expect } from "vitest";
import { parseProblemMessage } from "@/lib/api/client-error";

// Helper membuat Response RFC 9457 sintetis untuk setiap skenario uji
function makeProblemResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });
}

describe("Helper Pesan Galat Klien (lib/api/client-error.ts)", () => {
  // Status 400, 401, 403, 404, 409, 429 tanpa field detail memakai pesan default ramah
  it.each([
    [400, /Format permintaan tidak valid/i],
    [401, /Sesi Anda telah berakhir/i],
    [403, /tidak memiliki izin/i],
    [404, /tidak ditemukan/i],
    [409, /konflik/i],
    [429, /Terlalu banyak permintaan/i],
  ])("memetakan status HTTP %i ke pesan default Bahasa Indonesia", async (status, pattern) => {
    const parsed = await parseProblemMessage(makeProblemResponse(status, { title: "Error" }));
    expect(parsed.message).toMatch(pattern);
  });

  // Status 422 mengekstrak fieldErrors terstruktur untuk validasi form klien
  it("memetakan status 422 beserta fieldErrors yang bersih", async () => {
    const res = makeProblemResponse(422, {
      detail: "Input penarikan tidak valid.",
      errors: {
        amountIdr: ["Nominal minimal Rp10.000."],
        emptyField: [],
      },
    });

    const parsed = await parseProblemMessage(res);
    expect(parsed.message).toBe("Input penarikan tidak valid.");
    expect(parsed.fieldErrors).toEqual({
      amountIdr: ["Nominal minimal Rp10.000."],
    });
  });

  // Status 500 menyembunyikan pesan internal server agar tidak bocor ke UI
  it("menyembunyikan detail teknis internal pada status HTTP 500", async () => {
    const res = makeProblemResponse(500, {
      detail: "ECONNREFUSED postgresql://internal:5432",
    });

    const parsed = await parseProblemMessage(res);
    expect(parsed.message).toMatch(/kendala pada server/i);
    expect(parsed.message).not.toContain("ECONNREFUSED");
    expect(parsed.message).not.toContain("postgresql://");
  });
});
