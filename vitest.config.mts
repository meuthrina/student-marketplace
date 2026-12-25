/**
 * Konfigurasi Vitest 2-project (`unit` & `integrasi`) beserta cakupan V8 di level root.
 * Project `unit` berjalan cepat tanpa DB, sedangkan `integrasi` memakai DB `studance_test`
 * secara sekuensial dengan safety guard `tests/setup-integrasi.ts`.
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

// Daftar plugin Vite bersama untuk JSX React dan alias path TypeScript
const sharedPlugins = [react(), tsconfigPaths()];

export default defineConfig({
  // Aktifkan plugin di konfigurasi root agar diwarisi oleh seluruh project
  plugins: sharedPlugins,
  test: {
    // Kembalikan global stub (mis. fetch) secara otomatis setelah tiap pengujian
    unstubGlobals: true,
    // Konfigurasi cakupan kode V8 di level root agar menggabungkan `unit` + `integrasi`
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "lib/validations/**/*.ts",
        "lib/auth/guards.ts",
        "lib/api/origin.ts",
        "lib/api/client-error.ts",
        "lib/eksternal/email.ts",
        "lib/crypto/key-lifecycle.ts",
        "lib/dal/jasa.ts",
        "lib/dal/pesanan.ts",
        "lib/dal/dompet.ts",
        "lib/dal/verifikasi.ts",
        "app/etalase-saya/actions.ts",
        "app/admin/actions.ts",
      ],
      thresholds: {
        lines: 70,
        branches: 60,
      },
    },
    // Pisahkan eksekusi menjadi 2 project independen: `unit` dan `integrasi`
    projects: [
      {
        extends: true,
        test: {
          // Nama project pengujian unit terisolasi
          name: "unit",
          // Cakupan file pengujian unit (validasi, komponen, eksternal, keamanan, kripto)
          include: [
            "tests/validations/**/*.test.ts",
            "tests/components/**/*.test.{ts,tsx}",
            "tests/eksternal/**/*.test.ts",
            "tests/security/**/*.test.ts",
            "tests/crypto/**/*.test.ts",
          ],
          // Environment bawaan Node (komponen React memakai direktif jsdom per file)
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          // Nama project pengujian integrasi berbasis database uji
          name: "integrasi",
          // Cakupan file pengujian integrasi
          include: ["tests/integration/**/*.test.ts"],
          // Environment Node untuk DAL, API Route Handlers, dan Prisma
          environment: "node",
          // Nonaktifkan paralelisme antar-file agar transaksi DB uji tidak saling bentrok
          fileParallelism: false,
          // Muat variabel environment mode `test` (.env.test)
          env: loadEnv("test", process.cwd(), ""),
          // Jalankan safety guard DB uji dan mock server-only sebelum file integrasi
          setupFiles: ["./tests/setup-integrasi.ts"],
        },
      },
    ],
  },
});
