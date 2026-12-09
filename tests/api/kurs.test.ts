import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/eksternal/kurs", () => ({
  ambilKurs: vi.fn(),
}));

import { ambilKurs } from "@/lib/eksternal/kurs";
import { GET } from "@/app/api/v1/kurs/route";

describe("GET /api/v1/kurs", () => {
  it("200 dan Cache-Control no-store bila data kurs tersedia", async () => {
    const dataKurs = {
      base: "USD",
      target: "IDR" as const,
      kursIdr: 16250.5,
      tanggal: "2026-12-09",
    };
    vi.mocked(ambilKurs).mockResolvedValue(dataKurs);

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual(dataKurs);
  });

  it("503 Problem Details bila layanan kurs gagal", async () => {
    vi.mocked(ambilKurs).mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("Content-Type")).toContain(
      "application/problem+json"
    );
  });
});
