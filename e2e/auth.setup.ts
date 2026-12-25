/**
 * Setup autentikasi Playwright E2E: melakukan login melalui halaman `/masuk`
 * untuk tiga peran uji (Admin, Mahasiswa Terverifikasi, dan Pengguna/Klien biasa)
 * lalu menyimpan cookie sesi ke `playwright/.auth/*.json` (diabaikan Git).
 * Acuan: prisma/seed.ts & app/masuk/page.tsx
 */

import fs from "node:fs";
import path from "node:path";
import { test as setup, expect, type Page } from "@playwright/test";

// Direktori penyimpanan state cookie sesi sementara khusus Playwright
const AUTH_DIR = path.resolve(process.cwd(), "playwright", ".auth");

// Kata sandi sintetis akun seed (diambil dari env, tidak memakai kredensial produksi)
const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "StudanceDev#2026!";

// Helper login melalui form `/masuk` memakai semantic locator
async function loginAndSaveState(
  page: Page,
  email: string,
  storageFile: string
) {
  await page.goto("/masuk");
  await page.getByLabel(/email akun/i).fill(email);
  await page.getByLabel(/^kata sandi$/i).fill(SEED_PASSWORD);
  await page.getByRole("button", { name: /^masuk$/i }).click();

  // Tunggu hingga redirect ke beranda selesai setelah autentikasi sukses
  await expect(page).not.toHaveURL(/\/masuk/);

  fs.mkdirSync(AUTH_DIR, { recursive: true });
  await page.context().storageState({ path: path.join(AUTH_DIR, storageFile) });
}

setup("simpan sesi Administrator", async ({ page }) => {
  await loginAndSaveState(page, "admin@studance.local", "admin.json");
});

setup("simpan sesi Mahasiswa Terverifikasi", async ({ page }) => {
  await loginAndSaveState(
    page,
    "nadia.safira@student.universitaspertamina.ac.id",
    "verified.json"
  );
});

setup("simpan sesi Pengguna/Klien Biasa", async ({ page }) => {
  await loginAndSaveState(page, "klien@studance.local", "user.json");
});
