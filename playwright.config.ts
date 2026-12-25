/**
 * Konfigurasi Playwright E2E untuk menguji aplikasi Studance secara penuh
 * (alur inti, otorisasi negatif/IDOR, headers, CSRF, dan XSS) terhadap
 * basis data uji terisolasi (`studance_test`).
 * Acuan: docs/kebutuhan.md, docs/arsitektur.md & docs/keamanan.md
 */

import path from "node:path";
import dotenv from "dotenv";
import { defineConfig, devices } from "@playwright/test";

// Muat konfigurasi environment pengujian dari berkas .env.test
dotenv.config({ path: path.resolve(process.cwd(), ".env.test"), override: true });

// Pastikan server E2E menggunakan port & host lokal tetap agar cookie sesi konsisten
const BASE_URL = "http://127.0.0.1:3000";

export default defineConfig({
  // Direktori seluruh skenario uji end-to-end (terpisah dari Vitest)
  testDir: "./e2e",
  // Jalankan berurutan dengan 1 worker untuk mencegah race condition pada studance_test
  workers: 1,
  fullyParallel: false,
  // Kosongkan, migrasikan, dan seed studance_test sebelum seluruh suite berjalan
  globalSetup: "./e2e/global-setup.ts",
  // Konfigurasi browser & pelacakan bersama
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  // Jalankan build produksi lalu server lokal Next.js dengan env DB uji terisolasi
  webServer: {
    command: "npx next start -H 127.0.0.1 -p 3000",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL ?? "",
      BETTER_AUTH_URL: BASE_URL,
      BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "",
      // Kosongkan API key email agar alur E2E berjalan terisolasi pada mode fallback
      EMAIL_API_KEY: "",
      EMAIL_PROVIDER: "disabled",
    },
  },
  // Dua proyek: `setup` untuk login multi-peran dan `chromium` sebagai penguji utama
  projects: [
    {
      name: "setup",
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
});
