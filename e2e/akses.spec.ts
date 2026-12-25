/**
 * Pengujian E2E negatif untuk kontrol akses (RBAC) dan pencegahan IDOR:
 * - Pengguna tanpa sesi diarahkan ke `/masuk` pada `/dompet` & `/admin`,
 *   serta menerima 401 pada `/api/v1/dompet`.
 * - Pengguna biasa ditolak mengakses `/admin` dan ditolak (403) saat mencoba
 *   menghapus jasa/proyek milik pengguna lain.
 * Acuan: docs/keamanan.md & security/access-test.md
 */

import { test, expect } from "@playwright/test";

test.describe("Kontrol Akses Negatif & Anti-IDOR", () => {
  // Pengguna tanpa sesi dialihkan ke /masuk untuk rute privat
  test("tanpa sesi: /dompet dan /admin dialihkan ke /masuk, API /dompet 401", async ({
    page,
  }) => {
    await page.goto("/dompet");
    await expect(page).toHaveURL(/\/masuk/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/masuk/);

    const walletRes = await page.request.get("/api/v1/dompet");
    expect(walletRes.status()).toBe(401);
    expect(walletRes.headers()["content-type"]).toContain("application/problem+json");
  });

  // Pengguna biasa (klien) ditolak mengakses /admin dan menghapus jasa mahasiswa lain
  test("pengguna biasa ditolak mengakses /admin dan ditolak menghapus jasa milik orang lain", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      storageState: "playwright/.auth/user.json",
    });
    const page = await context.newPage();

    try {
      await page.goto("/admin");
      await expect(page).not.toHaveURL(/\/admin$/);
      await expect(
        page.getByRole("tab", { name: /manajemen kunci ed25519/i })
      ).toHaveCount(0);

      // IDOR: klien mencoba menghapus jasa milik Nadia (`seed-service-001`)
      const idorRes = await page.request.delete("/api/v1/jasa/seed-service-001");
      expect([403, 404]).toContain(idorRes.status());
      expect(idorRes.headers()["content-type"]).toContain("application/problem+json");
    } finally {
      await context.close();
    }
  });

  // Mahasiswa lain ditolak menghapus proyek milik klien (IDOR pada /api/v1/proyek/[id])
  test("mahasiswa ditolak menghapus proyek milik klien lain (IDOR)", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      storageState: "playwright/.auth/verified.json",
    });
    const page = await context.newPage();

    try {
      const idorRes = await page.request.delete("/api/v1/proyek/seed-proj-001");
      expect([403, 404]).toContain(idorRes.status());
      expect(idorRes.headers()["content-type"]).toContain("application/problem+json");
    } finally {
      await context.close();
    }
  });
});
