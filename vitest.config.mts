/**
 * Konfigurasi Vitest untuk pengujian unit, integrasi API/DAL, kriptografi, dan komponen.
 * Environment default tetap 'node' agar pengujian backend/kripto cepat dan terisolasi;
 * file uji komponen memakai directive `// @vitest-environment jsdom`.
 */

import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => ({
  // Plugin React mengaktifkan transform JSX untuk pengujian komponen klien
  plugins: [react(), tsconfigPaths()],
  test: {
    // Environment bawaan Node untuk API Route Handlers, DAL, dan modul kriptografi
    environment: "node",
    // Mencakup berkas pengujian TypeScript maupun TSX
    include: ["tests/**/*.test.{ts,tsx}"],
    // Muat variabel environment sesuai mode uji (.env / .env.test)
    env: loadEnv(mode, process.cwd(), ""),
    // Nonaktifkan paralelisme antar-file agar tes basis data `studance_test` tidak bentrok
    fileParallelism: false,
    // Otomatis kembalikan global stub seperti fetch setelah tiap pengujian
    unstubGlobals: true,
  },
}));
