/**
 * Pengujian E2E keamanan dasar:
 * - Header keamanan HTTP pada respons `GET /`.
 * - Proteksi CSRF (`Origin` asing & `Sec-Fetch-Site: cross-site`) dengan sesi sah.
 * - Perlindungan Stored XSS pada rendering teks judul jasa di `/cari-jasa`.
 * Acuan: next.config.ts, lib/api/origin.ts & docs/keamanan.md
 */

import { test, expect } from "@playwright/test";

test.describe("Keamanan Web (Headers, CSRF & XSS)", () => {
  // Memeriksa seluruh header keamanan HTTP wajib pada halaman utama
  test("GET / menyertakan security headers lengkap dan menyembunyikan x-powered-by", async ({
    request,
  }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);

    const headers = res.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBeTruthy();
    expect(headers["permissions-policy"]).toBeTruthy();
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  // Memastikan CSRF menolak Origin asing & Sec-Fetch-Site cross-site walau cookie sesi sah
  test("POST /api/v1/jasa dengan cookie sah tetap ditolak 403 saat CSRF terdeteksi", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      storageState: "playwright/.auth/verified.json",
    });

    try {
      const foreignOriginRes = await context.request.post("/api/v1/jasa", {
        headers: {
          origin: "https://jahat.example",
          "content-type": "application/json",
        },
        data: { title: "Percobaan CSRF Origin" },
      });
      expect(foreignOriginRes.status()).toBe(403);
      expect(foreignOriginRes.headers()["content-type"]).toContain(
        "application/problem+json"
      );

      const crossSiteRes = await context.request.post("/api/v1/jasa", {
        headers: {
          "sec-fetch-site": "cross-site",
          "content-type": "application/json",
        },
        data: { title: "Percobaan CSRF Sec-Fetch-Site" },
      });
      expect(crossSiteRes.status()).toBe(403);
      expect(crossSiteRes.headers()["content-type"]).toContain(
        "application/problem+json"
      );
    } finally {
      await context.close();
    }
  });

  // Memastikan payload HTML/XSS di judul jasa di-escape sebagai teks biasa
  test("payload Stored XSS pada judul jasa tidak dieksekusi di browser", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      storageState: "playwright/.auth/verified.json",
    });
    const page = await context.newPage();
    const xssPayload = 'Uji Aman <img src=x onerror="window.__xss=1">';
    let createdServiceId: string | null = null;

    try {
      const createRes = await context.request.post("/api/v1/jasa", {
        data: {
          title: xssPayload,
          category: "Web Development",
          description:
            "Deskripsi layanan sintetis untuk menguji bahwa HTML dan script berbahaya selalu dirender sebagai teks biasa di React.",
          packages: [
            {
              tier: "BASIC",
              name: "Paket Uji",
              description: "Paket dasar khusus pengujian E2E anti-XSS.",
              priceIdr: 150000,
              deliveryDays: 3,
              maxRevisions: 1,
            },
          ],
        },
      });
      expect(createRes.status()).toBe(201);
      const created = (await createRes.json()) as { id: string };
      createdServiceId = created.id;

      await page.goto(`/cari-jasa/${createdServiceId}`);
      await expect(page.getByText(xssPayload)).toBeVisible();

      const xssFlag = await page.evaluate(
        () => (window as unknown as { __xss?: unknown }).__xss
      );
      expect(xssFlag).toBeUndefined();
    } finally {
      // Bersihkan data uji XSS agar katalog tetap bersih
      if (createdServiceId) {
        await context.request.delete(`/api/v1/jasa/${createdServiceId}`);
      }
      await context.close();
    }
  });
});
