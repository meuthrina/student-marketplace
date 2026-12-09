import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { ambilKurs } from "@/lib/eksternal/kurs";

const balasFetch = (fn: () => Promise<Response>) =>
  vi.stubGlobal("fetch", vi.fn(fn));

describe("ambilKurs dengan fetch tiruan", () => {
  it("mengembalikan objek Kurs dari respons Frankfurter valid", async () => {
    balasFetch(async () =>
      Response.json({
        base: "USD",
        date: "2026-12-09",
        rates: { IDR: 16250.5 },
      })
    );

    expect(await ambilKurs()).toEqual({
      base: "USD",
      target: "IDR",
      kursIdr: 16250.5,
      tanggal: "2026-12-09",
    });

    const calledUrl = String(vi.mocked(fetch).mock.calls[0][0]);
    expect(calledUrl).toContain("base=USD");
    expect(calledUrl).toContain("symbols=IDR");
  });

  it("mengembalikan null bila layanan membalas status 503", async () => {
    balasFetch(async () => new Response("sibuk", { status: 503 }));
    expect(await ambilKurs()).toBeNull();
  });

  it("mengembalikan null bila format JSON respons berubah", async () => {
    balasFetch(async () =>
      Response.json({
        base: "USD",
        date: "2026-12-09",
        rates: { IDR: "bukan-angka" },
      })
    );
    expect(await ambilKurs()).toBeNull();
  });

  it("mengembalikan null bila waktu tunggu habis (TimeoutError)", async () => {
    balasFetch(async () => {
      throw new DOMException("habis", "TimeoutError");
    });
    expect(await ambilKurs()).toBeNull();
  });

  it("mengembalikan null bila jaringan atau DNS gagal (TypeError)", async () => {
    balasFetch(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await ambilKurs()).toBeNull();
  });
});
