<!--
  Dokumen docs/praktikum/perf/kondisi-uji.md mencatat kondisi lingkungan, parameter uji,
  dan hasil pengukuran awal (baseline M14-1) untuk Praktikum Modul 14 PAW pada branch
  `praktikum/modul-14`. Acuan: docs/arsitektur.md & docs/kebutuhan.md
-->

# Kondisi Uji & Pengukuran Awal (Baseline M14-1) — Praktikum Modul 14 PAW

Dokumen ini mengunci kondisi pengujian performa agar perbandingan **sebelum** (`M14-1`) dan **sesudah** (`M14-2`) pada halaman katalog jasa (`/cari-jasa`) sah secara metodologis dan dapat direproduksi.

---

## 1. Lingkungan & Parameter Pengujian

| Parameter | Nilai Aktual |
| :--- | :--- |
| **Branch & Commit Awal (`sebelum`)** | `praktikum/modul-14` (bercabang dari `main` @ `9fd507d`) |
| **Tanggal Pengukuran** | 26 Desember 2026 |
| **Versi Lighthouse CLI** | `13.9.1` (`npx --yes lighthouse@13`) |
| **Versi Chrome / Browser** | `HeadlessChrome/159.0.0.0` (User-Agent simulasi: `Moto G Power (2022) / Chrome 159 Mobile`) |
| **Mode Lighthouse** | Seluler bawaan (`mobile`), *throttling* simulasi (*simulated* CPU 4× & jaringan mobile) |
| **Jumlah Ulangan & Agregasi** | **5 ulangan** per target, dilaporkan nilai **median** melalui `scripts/median-lh.mjs` |
| **Target URL Lokal (Build Produksi)** | `http://127.0.0.1:3000/cari-jasa` (`npm run build` lalu `npm run start`, bukan `next dev`) |
| **Target URL Produksi (Vercel)** | `https://studance-bice.vercel.app/cari-jasa` |
| **Runtime & Framework** | Node.js `v24.24.0`, Next.js `16.5.1` (Turbopack), React `19.3.0`, Prisma `7.10.1` |
| **Basis Data Lokal** | PostgreSQL via Docker (`student-marketplace-db-1`, `127.0.0.1:5433`, DB `studance_db`) |
| **Jumlah Data Seed Lokal** | `3` pengguna, **`31` layanan jasa aktif** (`1` patokan tes `seed-service-001` + `30` sintetis `perf-seed-01` s.d. `perf-seed-30`, total `93` paket `service_packages`), `2` proyek, `3` transaksi dompet, `1` kunci Ed25519 |
| **Spesifikasi Perangkat Lokal** | Microsoft Windows 11 Pro (`10.0.26300`), CPU `AMD Ryzen 5 7430U with Radeon Graphics` (6 core / 12 thread), RAM `15.4 GB` |

---

## 2. Ringkasan Median Lighthouse Awal (`sebelum` vs `prod-sebelum`)

Seluruh nilai dihitung oleh `node scripts/median-lh.mjs docs/praktikum/perf <awalan>` dari 5 berkas `.report.json` (berkas mentah `.report.json` diabaikan oleh `.gitignore`):

| Metrik (Median 5 Ulangan) | Lokal Produksi (`sebelum`) | Produksi Vercel (`prod-sebelum`) |
| :--- | :---: | :---: |
| **Skor Performa** (`0–100`) | **99** | **99** |
| **LCP** (`largest-contentful-paint`) | **913 ms** | **2.111 ms** |
| **TBT** (`total-blocking-time`) | **92 ms** | **31 ms** |
| **TTFB** (`server-response-time`) | **3 ms** | **19 ms** |
| **CLS** (`cumulative-layout-shift`) | **0.000** | **0.000** |
| **Elemen LCP** | `<h1 class="font-editorial ...">Cari Jasa Terverifikasi</h1>` | `<h1 class="font-editorial ...">Cari Jasa Terverifikasi</h1>` |

- Tangkapan layar laporan HTML Lighthouse lokal: [`ss-01-lh-sebelum.png`](../image/modul-14/ss-01-lh-sebelum.png)

---

## 3. Audit Playwright CDP (INP 4× CPU), Bundle (`next analyze`), & Query Prisma

### A. INP & Elemen LCP (CPU Throttling 4×)
- **LCP (Playwright Desktop 4× CPU):** `308 ms` pada elemen `<h1>` (`Cari Jasa Terverifikasi`).
- **Interaksi Terburuk (INP 4× CPU):** **`24 ms`** (`keydown` pada `INPUT#filter-q`, `processingStart: 5 ms`, `processingEnd: 9 ms`; interaksi `pointerdown` dan `keydown` lainnya `16 ms`).
- **Media & Font pada `/cari-jasa`:**
  - `<img>`: `0` elemen (model `Service` pada `prisma/schema.prisma` belum memiliki kolom gambar/thumbnail; kartu katalog menampilkan teks, lencana kategori/ketersediaan, dan `32` ikon SVG ringan dari `lucide-react`).
  - `next/font`: `Inter` (`100 900`, `display: swap`) dan `Instrument Serif` (`400`, `display: swap`) sudah termuat secara self-hosted melalui `app/layout.tsx`.
- Tangkapan layar kondisi interaksi `/cari-jasa`: [`ss-02-perf-sebelum.png`](../image/modul-14/ss-02-perf-sebelum.png)

### B. Audit Bundle Klien (`next analyze` & CDP `Network` Cache Disabled)
- **Total JS Transferred (`/cari-jasa`, cache disabled):** **`158.91 KB`** (`162.719` bytes across `12` requests).
- **3 Chunk JS Klien Terbesar yang Diunduh pada `/cari-jasa` (Playwright CDP):**
  1. `/_next/static/chunks/1suz2d_i2qgdt.js` — **`71.38 KB`** transferred (`224.24 KB` raw) — `react-dom-client.production.js` & React runtime.
  2. `/_next/static/chunks/05b21ebdoe9nf.js` — **`36.90 KB`** transferred (`131.52 KB` raw) — Next.js App Router, `react-server-dom-turbopack-client`, & Segment Cache runtime.
  3. `/_next/static/chunks/2k9w98h7m9s1h.js` — **`10.42 KB`** transferred (`29.18 KB` raw) — Komponen klien layout (`Navbar`, `MobileNav`, ikon `lucide-react`).
- **3 Modul Klien Terbesar dari `npx next analyze --output` (route `/cari-jasa`):**
  1. `next/dist/compiled/react-dom/cjs/react-dom-client.production.js` (`204.288 B` raw / `64.362 B` compressed)
  2. `next/dist/build/polyfills/polyfill-nomodule.js` (`112.594 B` raw / `39.434 B` compressed — hanya dimuat browser legacy)
  3. `next/dist/compiled/react-server-dom-turbopack/cjs/react-server-dom-turbopack-client.browser.production.js` (`24.053 B` raw / `7.813 B` compressed)

### C. Audit Query Prisma (`PRISMA_LOG=query`)
- Akses 1 kali ke `http://127.0.0.1:3000/cari-jasa` (server produksi lokal cold-start) menghasilkan **`4` baris `prisma:query`**:
  1. `SELECT COUNT(*) ... FROM services WHERE status = 'ACTIVE'`
  2. `SELECT id, provider_id, title, slug, category, description, status, moderation_reason, created_at, updated_at FROM services WHERE status = 'ACTIVE' ORDER BY created_at DESC LIMIT 12 OFFSET 0`
  3. `SELECT id, name, campus_name, campus_domain, is_available, student_status FROM users WHERE id IN ($1..$12)`
  4. `SELECT id, service_id, tier, name, description, price_idr, delivery_days, max_revisions, created_at, updated_at FROM service_packages WHERE service_id IN ($1..$12) ORDER BY price_idr ASC`
- **Status N+1:** Tidak ditemukan pola N+1 di `lib/dal/jasa.ts` maupun `lib/dal/proyek.ts` (relasi sudah di-batch oleh Prisma memakai klausa `IN (...)`).
- **Temuan Over-Fetching & Indeks untuk M14-2:**
  1. `listServices` menarik seluruh kolom `services` (termasuk `description`, `moderation_reason`, `updated_at`) dan **seluruh 3 paket** (`service_packages` lengkap 10 kolom × 36 baris) padahal kartu katalog hanya butuh `startingPriceIdr` (`take: 1`, `select: { priceIdr: true }`).
  2. Tabel `services` belum memiliki indeks komposit `@@index([status, createdAt])` untuk pola kueri utama `WHERE status = 'ACTIVE' ORDER BY created_at DESC`.
  3. `app/layout.tsx` memanggil `getInitialNavUser()` di dua komponen paralel (`NavbarWithSession` dan `MobileNavWithSession`) tanpa `React.cache()`, sehingga kueri sesi & `db.user.findUnique` dieksekusi ganda saat pengguna terautentikasi.
  4. `next.config.ts` & rute `/cari-jasa`: `export const instant = false;` dan evaluasi optimasi render delay (`elementRenderDelay` ~1.018 ms pada Lighthouse mobile simulasi) serta pengurangan payload RSC/JS klien.


---

## 4. Hasil Pengukuran Ulang Lokal Pasca-Optimasi (`sesudah` — M14-2)

### A. Ringkasan 4 Optimasi + Pemantauan Web Vitals yang Diterapkan
1. **Eliminasi Over-Fetching (`lib/dal/jasa.ts`):** `listServices` diubah dari `include` penuh menjadi proyeksi `select` minimal (`services`: 7 kolom tanpa `description`/`moderationReason`/`updatedAt`; `provider`: 4 kolom; `packages`: hanya `priceIdr` + `take: 1`).
2. **Indeks Komposit Database (`prisma/schema.prisma` + migrasi `20261225194238_add_perf_indexes_service_catalog`):** Ditambahkan `@@index([status, createdAt])` pada `Service` dan `@@index([serviceId, priceIdr])` pada `ServicePackage`. Bukti `EXPLAIN ANALYZE` disimpan di [`docs/bukti/modul-14-explain.txt`](../../bukti/modul-14-explain.txt):
   - Default planner (31 baris): `Seq Scan on services` (`0.117 ms`).
   - Dengan `SET enable_seqscan = off`: `Index Scan Backward using services_status_created_at_idx` (`0.085 ms`, tanpa node `Sort`) dan `Index Only Scan using service_packages_service_id_price_idr_idx` (`0.054 ms`).
3. **Deduplikasi Kueri Sesi Root Layout (`app/layout.tsx`):** `getInitialNavUser()` dibungkus dengan `React.cache()` agar `NavbarWithSession` dan `MobileNavWithSession` tidak mengeksekusi `auth.api.getSession()` + `db.user.findUnique()` dua kali dalam satu request.
4. **Code Splitting Kondisional (`components/layout/Navbar.tsx`):** `NavbarProfileDropdown` dan `NavbarTabletDrawer` dimuat secara lazy dengan `next/dynamic(..., { ssr: false })` dan hanya di-render saat menu dibuka (overlay, nol CLS).
5. **Pemantauan Web Vitals Produksi (`components/layout/WebVitals.tsx`, `app/api/v1/vitals/route.ts`, `app/layout.tsx`):** `<WebVitals />` aktif khusus `NODE_ENV === "production"` memakai `navigator.sendBeacon` tanpa query string/PII; endpoint `POST /api/v1/vitals` memvalidasi payload ketat via Zod (`204` valid, `400` invalid) dan menulis 1 baris JSON terstruktur ke `stdout`. `proxy.ts` tidak mencegat `/api/v1/vitals`.

### B. Perbandingan Median Lokal (`sebelum` vs `sesudah` — 5 Ulangan Identik)

| Metrik | Lokal `sebelum` (M14-1) | Lokal `sesudah` (M14-2) | Catatan |
| :--- | :---: | :---: | :--- |
| **Skor Performa Lighthouse** | **99** | **97** | Tetap di zona hijau (`>= 95`); fluktuasi normal TBT lokal |
| **LCP (median 5×)** | **913 ms** | **915 ms** | Stabil (`< 1.000 ms`), elemen LCP tetap `<h1>Cari Jasa Terverifikasi</h1>` |
| **TBT (median 5×)** | **92 ms** | **104 ms** | Variansi normal simulasi CPU lokal (`< 200 ms`) |
| **TTFB (median 5×)** | **3 ms** | **4 ms** | Stabil (`< 10 ms`) |
| **CLS (median 5×)** | **0.000** | **0.000** | Nol pergeseran tata letak pasca `next/dynamic` & `<WebVitals />` |
| **INP Terburuk (Playwright 4× CPU)** | **24 ms** | **24 ms** | Sangat responsif (`<< 200 ms`) |
| **Total JS Transferred (CDP, cache disabled)** | **158.91 KB** | **162.81 KB** | Trade-off nyata: chunk Navbar menyusut via `next/dynamic`, sementara pustaka `next/web-vitals` menambah ~`3.9 KB` |
| **Jumlah `prisma:query` (`/cari-jasa`)** | **4 baris** | **4 baris** | Tanpa N+1; proyeksi kolom menyusut drastis (`services` 10→7 kolom, `users` 6→4 kolom, `service_packages` 10→3 kolom) |
| **Uji `POST /api/v1/vitals`** | — | **204** (valid) / **400** (invalid) | Log JSON `{"jenis":"web-vital",...}` terverifikasi baik dari uji manual maupun beacon nyata browser |

- Tangkapan layar laporan HTML Lighthouse lokal pasca-optimasi: [`ss-03-lh-sesudah.png`](../image/modul-14/ss-03-lh-sesudah.png)


---

## 5. Hasil Pengukuran Ulang Produksi Vercel (`prod-sesudah` — M14-3)

- **Commit Produksi yang Diukur:** `5264714` (merge PR #15 dari `praktikum/modul-14`, memuat commit optimasi `11b3865`)
- **Target URL:** `https://studance-bice.vercel.app/cari-jasa`
- **Jumlah Ulangan & Agregasi:** 5 ulangan identik (`Lighthouse 13.9.1`, `HeadlessChrome/159.0.0.0`, mode mobile simulated), dilaporkan median melalui `node scripts/median-lh.mjs docs/praktikum/perf prod-sesudah`:

| Metrik (Median 5 Ulangan) | Produksi `prod-sebelum` (`9fd507d`) | Produksi `prod-sesudah` (`5264714`) | Selisih |
| :--- | :---: | :---: | :---: |
| **Skor Performa** (`0–100`) | **99** | **99** | `0` |
| **LCP** (`largest-contentful-paint`) | **2.111 ms** | **2.136 ms** | `+25 ms` (noise jaringan ~1%, tetap `<= 2.500 ms`) |
| **TBT** (`total-blocking-time`) | **31 ms** | **27 ms** | `-4 ms` (`-12,9%`) |
| **TTFB** (`server-response-time`) | **19 ms** | **20 ms** | `+1 ms` |
| **CLS** (`cumulative-layout-shift`) | **0.000** | **0.000** | `0.000` |
| **Elemen LCP** | `<h1>Cari Jasa Terverifikasi</h1>` | `<h1>Cari Jasa Terverifikasi</h1>` | Tetap |
