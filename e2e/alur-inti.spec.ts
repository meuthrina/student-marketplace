/**
 * Pengujian E2E alur inti lintas peran Studance:
 * - Tamu (tanpa sesi) menjelajahi katalog jasa & papan proyek publik.
 * - Mahasiswa Terverifikasi mengakses `/profil` & registri kunci publik Ed25519.
 * - Administrator membuka tab Manajemen Kunci Ed25519 pada `/admin`.
 * Acuan: docs/kebutuhan.md & docs/arsitektur.md
 */

import { test, expect } from "@playwright/test";

test.describe("Alur Inti Multi-Peran", () => {
  // Tamu tanpa sesi dapat membuka katalog jasa dan papan proyek publik
  test("tamu dapat membuka /cari-jasa dan /cari-proyek tanpa galat", async ({ page }) => {
    await page.goto("/cari-jasa");
    await expect(
      page.getByRole("heading", { name: /cari jasa terverifikasi/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Desain UI\/UX Landing Page & Dashboard Web/i)
    ).toBeVisible();

    await page.goto("/cari-proyek");
    await expect(
      page.getByRole("heading", { name: /cari proyek terbuka/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Redesain Website Profil UMKM Kopi Nusantara/i)
    ).toBeVisible();
  });

  // Mahasiswa Terverifikasi mengakses /profil & endpoint publik registri kunci Ed25519
  test("mahasiswa terverifikasi dapat membuka /profil dan membaca registri kunci Ed25519", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      storageState: "playwright/.auth/verified.json",
    });
    const page = await context.newPage();

    try {
      await page.goto("/profil");
      await expect(
        page.getByRole("heading", { name: /nadia safira/i })
      ).toBeVisible();
      await expect(
        page.getByText(/mahasiswa aktif terverifikasi \(universitaspertamina\.ac\.id\)/i)
      ).toBeVisible();

      const keysRes = await page.request.get("/api/v1/portofolio/keys");
      expect(keysRes.status()).toBe(200);
      const keysBody = (await keysRes.json()) as {
        data: { keys: Array<{ status: string; fingerprintSha256: string | null }> };
      };
      expect(keysBody.data.keys.length).toBeGreaterThan(0);
      expect(keysBody.data.keys[0]?.fingerprintSha256).toBeTruthy();
    } finally {
      await context.close();
    }
  });

  // Administrator melihat tab Manajemen Kunci Ed25519 beserta sidik jari kunci aktif
  test("admin dapat membuka /admin dan melihat tab Manajemen Kunci Ed25519", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      storageState: "playwright/.auth/admin.json",
    });
    const page = await context.newPage();

    try {
      await page.goto("/admin");
      const keyTab = page.getByRole("tab", { name: /manajemen kunci ed25519/i });
      await expect(keyTab).toBeVisible();
      await keyTab.click();

      await expect(
        page.getByText(/daftar kunci penandatanganan platform/i)
      ).toBeVisible();
      await expect(
        page.getByRole("cell", { name: /studance-ed25519-dev-202612/i })
      ).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
