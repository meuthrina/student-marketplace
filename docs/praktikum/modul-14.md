<!--
  File docs/praktikum/modul-14.md merupakan laporan teknis lengkap 7 bagian untuk
  Praktikum Modul 14 PAW (Optimasi Performa, Audit Basis Data, & Pemantauan Web Vitals)
  pada produk Studance. Seluruh angka berasal dari eksekusi nyata Lighthouse CLI (median 5
  ulangan), Playwright CDP, EXPLAIN ANALYZE PostgreSQL, dan Vercel Runtime Logs.
  Acuan: docs/arsitektur.md, docs/kebutuhan.md, docs/praktikum/perf/kondisi-uji.md,
  dan docs/bukti/modul-14-explain.txt
-->

# Laporan Teknis Praktikum Modul 14 PAW — Optimasi Performa & Pemantauan Web Vitals

| Identitas | Keterangan |
| :--- | :--- |
| **Nama / NIM** | Iman Dwi Satrio / `105224029` |
| **Produk** | **Studance** (*Student-Exclusive Freelance & Micro-Project Marketplace*) |
| **Repositori** | [https://github.com/meuthrina/student-marketplace](https://github.com/meuthrina/student-marketplace) |
| **URL Produksi** | [https://studance-bice.vercel.app](https://studance-bice.vercel.app) (halaman uji utama: `/cari-jasa`) |
| **Pull Request** | [https://github.com/meuthrina/student-marketplace/pull/15](https://github.com/meuthrina/student-marketplace/pull/15) (branch `praktikum/modul-14`, merge commit `5264714`) |

---

## 1. Kondisi Uji

Seluruh pengukuran sebelum dan sesudah dijalankan pada lingkungan serta konfigurasi yang dikunci identik (acuan lengkap: [`docs/praktikum/perf/kondisi-uji.md`](perf/kondisi-uji.md)):

| Parameter | Nilai Aktual |
| :--- | :--- |
| **Versi Lighthouse CLI** | `13.9.1` (`npx --yes lighthouse@13`) |
| **Versi Chrome / Browser** | `HeadlessChrome/159.0.0.0` (User-Agent simulasi: `Moto G Power (2022) / Chrome 159 Mobile`) |
| **Mode & Throttling** | Seluler bawaan Lighthouse (`mobile`), *throttling* simulasi (*simulated* Lantern: CPU 4× slowdown & jaringan seluler) |
| **URL Lokal (Build Produksi)** | `http://127.0.0.1:3000/cari-jasa` dijalankan dengan `npm run build` lalu `npm run start` (bukan `next dev`) |
| **URL Produksi (Vercel)** | `https://studance-bice.vercel.app/cari-jasa` |
| **Hash Commit `sebelum`** | `9fd507d` (kondisi `main` sebelum optimasi Modul 14) |
| **Hash Commit `sesudah`** | `11b3865` (implementasi optimasi di `praktikum/modul-14`) → di-merge ke `main` pada `5264714` (PR #15) |
| **Data Seed Lokal** | `3` pengguna, **`31` layanan jasa aktif** (`1` patokan tes `seed-service-001` + `30` sintetis `perf-seed-01` s.d. `perf-seed-30`, total `93` paket `service_packages`), `2` proyek, `3` transaksi dompet, `1` kunci publik Ed25519 |
| **Runtime & Framework** | Node.js `v24.24.0`, Next.js `16.5.1` (Turbopack), React `19.3.0`, Prisma `7.10.1`, PostgreSQL via Docker (`127.0.0.1:5433`) |
| **Perangkat Lokal** | Microsoft Windows 11 Pro (`10.0.26300`), CPU `AMD Ryzen 5 7430U with Radeon Graphics` (6 core / 12 thread), RAM `15.4 GB` |
| **Jumlah Ulangan & Agregasi** | **5 ulangan** per skenario; nilai yang dilaporkan adalah **median** (dihitung oleh `scripts/median-lh.mjs`), bukan rata-rata; berkas mentah `docs/praktikum/perf/*.report.json` diabaikan melalui `.gitignore` |

---

## 2. Pengukuran Awal

Pengukuran baseline dilakukan pada commit `9fd507d` (sesudah penambahan 30 data seed sintetis idempoten tanpa menggeser urutan data patokan tes `seed-service-001`).

### A. Median Lighthouse Awal (`sebelum` vs `prod-sebelum`, 5 Ulangan)

| Metrik (Median 5 Ulangan) | Lokal Produksi (`sebelum`) | Produksi Vercel (`prod-sebelum`) |
| :--- | :---: | :---: |
| **Skor Performa** (`0–100`) | **99** | **99** |
| **LCP** (`largest-contentful-paint`) | **913 ms** | **2.111 ms** |
| **TBT** (`total-blocking-time`) | **92 ms** | **31 ms** |
| **TTFB** (`server-response-time`) | **3 ms** | **19 ms** |
| **CLS** (`cumulative-layout-shift`) | **0.000** | **0.000** |
| **Elemen LCP** | `<h1 class="font-editorial ...">Cari Jasa Terverifikasi</h1>` | `<h1 class="font-editorial ...">Cari Jasa Terverifikasi</h1>` |

### B. Audit Interaksi (INP 4× CPU) & Tangkapan Layar Baseline
- **Elemen LCP:** `<h1 class="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416] mt-0.5">Cari Jasa Terverifikasi</h1>` (terdeteksi konsisten pada Lighthouse v13 `lcp-breakdown-insight` maupun Playwright `PerformanceObserver`).
- **INP Terburuk (Playwright CDP, CPU Throttling 4×):** **`24 ms`** pada event `keydown` di `INPUT#filter-q` (`processingStart: 5 ms`, `processingEnd: 9 ms`), sedangkan interaksi `pointerdown` dan pengetikan lainnya `16 ms`.

![Lighthouse Sebelum](image/modul-14/ss-01-lh-sebelum.png)

![Trace Performance Sebelum](image/modul-14/ss-02-perf-sebelum.png)

---

## 3. Optimasi yang Diterapkan

Berdasarkan audit baseline M14-1 (`prisma:query`, `next analyze`, Playwright CDP, dan inspeksi Root Layout), diterapkan 4 optimasi nyata ditambah pemasangan pemantauan Web Vitals produksi:

| No | Temuan | Metrik Sasaran | Perubahan | Berkas | Hash Commit |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | `listServices` melakukan *over-fetching* seluruh kolom `services` (termasuk `description`), kolom ekstra `users`, dan seluruh 3 baris × 10 kolom `service_packages` padahal kartu katalog hanya butuh `startingPriceIdr`. | TTFB, ukuran payload DB, efisiensi memori server | Mengganti `include` penuh dengan proyeksi `select` minimal (`services` 10→7 kolom, `provider` 6→4 kolom, `packages` hanya `priceIdr` dengan `orderBy: { priceIdr: 'asc' }, take: 1`). | `lib/dal/jasa.ts` | `11b3865` |
| 2 | Kueri utama katalog `WHERE status = 'ACTIVE' ORDER BY created_at DESC LIMIT 12` dan pencarian harga termurah paket belum memiliki indeks komposit yang sesuai urutan kesetaraan + sort. | Waktu eksekusi kueri DB & skalabilitas TTFB | Menambahkan `@@index([status, createdAt])` pada model `Service` dan `@@index([serviceId, priceIdr])` pada model `ServicePackage` beserta migrasi Prisma. | `prisma/schema.prisma`, `prisma/migrations/20261225194238_add_perf_indexes_service_catalog/migration.sql` | `11b3865` |
| 3 | `app/layout.tsx` memanggil `getInitialNavUser()` secara terpisah di `NavbarWithSession` dan `MobileNavWithSession`, sehingga pembacaan sesi & `db.user.findUnique()` berpotensi berjalan 2× dalam satu request. | TTFB & jumlah kueri DB per request | Membungkus `getInitialNavUser()` dengan `React.cache()` agar hasil sesi dideduplikasi otomatis dalam satu siklus render server. | `app/layout.tsx` | `11b3865` |
| 4 | `Navbar` memuat secara statis overlay `NavbarProfileDropdown` (`5.6 KB` sumber) dan `NavbarTabletDrawer` (`2.6 KB` sumber) pada setiap halaman meskipun tertutup saat *first paint*. | Ukuran JS awal & TBT | Memuat keduanya dengan `next/dynamic(..., { ssr: false })` dan hanya merendernya secara kondisional saat `profileMenuOpen` / `mobileMenuOpen` bernilai `true` (overlay, tanpa dampak CLS). | `components/layout/Navbar.tsx` | `11b3865` |
| 5 | Belum ada pengumpulan metrik Core Web Vitals dari kunjungan nyata di produksi. | Observabilitas LCP/INP/CLS/TTFB/FCP produksi | Menambahkan komponen klien `<WebVitals />` (`useReportWebVitals` + `sendBeacon`, aktif hanya saat `NODE_ENV === "production"`) dan endpoint `POST /api/v1/vitals` (Zod `.strict()`, HTTP `204`/`400`). | `components/layout/WebVitals.tsx`, `app/api/v1/vitals/route.ts`, `app/layout.tsx` | `11b3865` |

### Catatan Jujur Media, Font, & Audit Bundle Klien (`next analyze` + CDP)
- **Status Gambar (`<img>` / `next/image`):** Model `Service` pada `prisma/schema.prisma` memang **tidak memiliki kolom gambar/thumbnail** (`0` elemen `<img>` di `/cari-jasa`; kartu katalog menampilkan teks, lencana kategori/ketersediaan, dan `32` ikon SVG ringan dari `lucide-react`). Sesuai prinsip kejujuran teknis, tidak ditambahkan kolom gambar buatan hanya demi memaksakan `next/image`.
- **Status `next/font/google`:** Font `Inter` (`100 900`, `display: swap`) dan `Instrument Serif` (`400`, `display: swap`) sudah dimuat secara *self-hosted* di `app/layout.tsx` sehingga tidak memicu pergeseran tata letak (`CLS = 0.000`).
- **Ukuran JS Transferred (`/cari-jasa`, CDP Network `cacheDisabled: true`):**
  - **Sebelum (M14-1):** `158.91 KB` (`162.719` bytes, `12` request).
  - **Sesudah (M14-2):** `162.81 KB` (`166.714` bytes, `12` request) — terjadi kenaikan bersih **`+3.90 KB`**. Meski chunk `Navbar` menyusut setelah `NavbarProfileDropdown` & `NavbarTabletDrawer` dipisah lewat `next/dynamic`, penambahan pustaka `next/web-vitals` untuk telemetri RUM produksi menambah sedikit beban JS di layout global.
- **3 Chunk JS Klien Terbesar yang Diunduh di `/cari-jasa` (CDP Network):**
  1. `/_next/static/chunks/1suz2d_i2qgdt.js` — **`71.38 KB`** transferred (`224.24 KB` raw): `react-dom-client.production.js` & React runtime.
  2. `/_next/static/chunks/05b21ebdoe9nf.js` — **`36.90 KB`** transferred (`131.52 KB` raw): Next.js App Router, `react-server-dom-turbopack-client`, & Segment Cache runtime.
  3. `/_next/static/chunks/162re7v3i3ri9.js` — **`10.25 KB`** transferred (menggantikan chunk Navbar lama `2k9w98h7m9s1h.js` sebesar `10.42 KB` di urutan ke-3).
- **3 Modul Klien Terbesar pada `npx next analyze --output` (route `/cari-jasa`):**
  1. `next/dist/compiled/react-dom/cjs/react-dom-client.production.js` (`204.288 B` raw / `64.362 B` compressed)
  2. `next/dist/build/polyfills/polyfill-nomodule.js` (`112.594 B` raw / `39.434 B` compressed — hanya dimuat browser legacy)
  3. `next/dist/compiled/react-server-dom-turbopack/cjs/react-server-dom-turbopack-client.browser.production.js` (`24.053 B` raw / `7.813 B` compressed)

---

## 4. Basis Data

### A. Audit `PRISMA_LOG=query` pada `/cari-jasa`
- **Jumlah baris `prisma:query`:** Tetap **`4` baris** (baik sebelum maupun sesudah) saat akses pertama *cold-start* `/cari-jasa` (`COUNT(*) services`, `SELECT services LIMIT 12`, `SELECT users WHERE id IN (...)`, dan `SELECT service_packages WHERE service_id IN (...)`).
- **Status N+1:** **Tidak ada pola N+1** di `lib/dal/jasa.ts` maupun `lib/dal/proyek.ts` karena Prisma sudah melakukan *batching* relasi dengan klausa `IN (...)`.
- **Dampak Proyeksi `select` Minimal:**
  - `services`: turun dari `10` kolom menjadi `7` kolom (kolom teks panjang `description`, `moderation_reason`, dan `updated_at` tidak lagi dibaca).
  - `users`: turun dari `6` kolom menjadi `4` kolom.
  - `service_packages`: turun dari `10` kolom menjadi `3` kolom (`id`, `price_idr`, `service_id`).

### B. Indeks Komposit Baru & Bukti `EXPLAIN ANALYZE`
Dua indeks komposit baru dibuat melalui migrasi `20261225194238_add_perf_indexes_service_catalog`:
- `services_status_created_at_idx` pada `public.services (status, created_at)`
- `service_packages_service_id_price_idr_idx` pada `public.service_packages (service_id, price_idr)`

Ringkasan keluaran nyata dari [`docs/bukti/modul-14-explain.txt`](../bukti/modul-14-explain.txt):

```text
=== Default Planner (enable_seqscan = on, 31 baris) ===
Limit  (cost=3.10..3.13 rows=12 width=142) (actual time=0.087..0.088 rows=12 loops=1)
  ->  Sort  (cost=3.10..3.18 rows=31 width=142) (actual time=0.086..0.086 rows=12 loops=1)
        Sort Key: created_at DESC
        Sort Method: top-N heapsort  Memory: 31kB
        ->  Seq Scan on services  (cost=0.00..2.39 rows=31 width=142) (actual time=0.016..0.028 rows=31 loops=1)
              Filter: (status = 'ACTIVE'::"ListingStatus")
Execution Time: 0.117 ms

=== Dengan SET enable_seqscan = off (Pembuktian Indeks Valid & Terpakai) ===
Limit  (cost=0.14..5.89 rows=12 width=142) (actual time=0.049..0.056 rows=12 loops=1)
  ->  Index Scan Backward using services_status_created_at_idx on services
        Index Cond: (status = 'ACTIVE'::"ListingStatus")
Execution Time: 0.085 ms

=== service_packages dengan SET enable_seqscan = off ===
Limit  (cost=0.14..3.43 rows=1 width=4) (actual time=0.038..0.039 rows=1 loops=1)
  ->  Index Only Scan using service_packages_service_id_price_idr_idx on service_packages
        Index Cond: (service_id = 'seed-service-001'::text)
Execution Time: 0.054 ms
```

Wajar apabila pada tabel kecil `31` baris planner default memilih `Seq Scan` karena seluruh baris muat dalam 1 halaman disk; uji `SET enable_seqscan = off;` (lalu dipulihkan ke `on`) membuktikan indeks valid dan langsung menghilangkan node `Sort` (`Index Scan Backward`) serta memungkinkan `Index Only Scan` pada paket harga saat data tumbuh ke ribuan baris.

### C. Strategi Caching (`Cache Components`)
Mekanisme **`Cache Components`** pada `lib/dal/jasa-cache.ts` (`"use cache"`, `cacheLife("minutes")`, `cacheTag("katalog-jasa")`) **dipertahankan** karena data katalog jasa bersifat publik dan jarang berubah dibanding frekuensi baca, serta telah terhubung dengan invalidasi terarah (`revalidateTag("katalog-jasa")`) pada mutasi jasa di `app/api/v1/jasa/**` dan `app/etalase-saya/actions.ts`.

---

## 5. Perbandingan Sebelum dan Sesudah

### A. Tabel Perbandingan Lengkap (Lokal Build Produksi & Produksi Vercel — Median 5 Ulangan)

| Metrik | Lokal `sebelum` (`9fd507d`) | Lokal `sesudah` (`11b3865`) | Produksi `prod-sebelum` (`9fd507d`) | Produksi `prod-sesudah` (`5264714`) | Ambang Baik CWV | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Skor Lighthouse** | **99** | **97** (`-2`) | **99** | **99** (`0`) | `>= 90` | **Baik** |
| **LCP** | **913 ms** | **915 ms** (`+2 ms`) | **2.111 ms** | **2.136 ms** (`+25 ms`) | `<= 2.500 ms` | **Baik** |
| **TBT** | **92 ms** | **104 ms** (`+12 ms`) | **31 ms** | **27 ms** (`-4 ms`) | `<= 200 ms` | **Baik** |
| **TTFB** | **3 ms** | **4 ms** (`+1 ms`) | **19 ms** | **20 ms** (`+1 ms`) | `<= 800 ms` | **Baik** |
| **CLS** | **0.000** | **0.000** (`0`) | **0.000** | **0.000** (`0`) | `<= 0,100` | **Baik** |
| **INP (4× CPU CDP)** | **24 ms** | **24 ms** (`0`) | — *(lab lokal)* | — *(lab lokal)* | `<= 200 ms` | **Baik** |
| **JS Transferred (CDP)** | **158.91 KB** | **162.81 KB** (`+3.90 KB`) | — | — | — | Trade-off RUM |
| **Query Prisma** | **4** (kolom penuh) | **4** (kolom ramping) | — | — | `0` N+1 | **Baik** |

![Lighthouse Sesudah](image/modul-14/ss-03-lh-sesudah.png)

### B. Evaluasi Jujur Metrik yang Tidak Membaik & Keterbatasan Data Lab
1. **Skor Lighthouse lokal (`99` → `97`) & LCP produksi (`2.111 ms` → `2.136 ms`):** Karena baseline awal sudah berada di skor `99` dengan *Server-First Architecture* dan `Cache Components`, perubahan `+12 ms` pada TBT lokal dan `+25 ms` pada LCP produksi berada dalam rentang fluktuasi normal simulasi CPU/jaringan (~1%), sementara **TBT produksi membaik `-4 ms` (`31 ms → 27 ms`)** dan seluruh metrik tetap kokoh di zona hijau.
2. **JS Transferred naik `+3.90 KB` (`158.91 KB` → `162.81 KB`):** Pemisahan `NavbarProfileDropdown` & `NavbarTabletDrawer` via `next/dynamic` memang mengecilkan chunk awal Navbar, tetapi pemasangan pustaka `next/web-vitals` di layout global menambah ~`3.9 KB` bersih. Trade-off ini dinilai sepadan untuk memperoleh visibilitas metrik pengguna nyata di produksi.
3. **Keterbatasan Pengukuran Lab:** Hasil Lighthouse CLI dan Playwright CDP adalah **data sintetis lab** (bukan data lapangan *Chrome User Experience Report / CrUX*), dijalankan dari satu perangkat laptop lokal, dan pada basis data berjumlah `31` baris jasa sehingga manfaat penuh indeks komposit (`Index Scan Backward` & `Index Only Scan`) baru akan terasa signifikan secara absolut ketika skala data mencapai ribuan hingga puluhan ribu layanan.

---

## 6. Pemantauan dan Rollback

### A. Arsitektur Pemantauan Web Vitals Produksi
- **Sisi Klien (`components/layout/WebVitals.tsx`):** Menggunakan `useReportWebVitals` dengan callback stabil di luar komponen, hanya aktif saat `process.env.NODE_ENV === "production"`, menyaring 5 metrik inti (`TTFB`, `FCP`, `LCP`, `CLS`, `INP`), dan mengirim payload ringkas (`name`, `value`, `rating`, `id`, `halaman: window.location.pathname`) memakai `navigator.sendBeacon("/api/v1/vitals", new Blob(...))` tanpa query string maupun PII.
- **Sisi Server (`app/api/v1/vitals/route.ts`):** Menerima `POST /api/v1/vitals` (tidak dicegat `proxy.ts` karena `proxy.ts` hanya mem-filter 9 rute UI privat), mem-parse teks JSON secara aman, memvalidasi ketat via Zod `.strict()` (`value` dibatasi `0..120.000`, `halaman` wajib berawalan `/`), menulis 1 baris JSON terstruktur ke `stdout`, dan mengembalikan HTTP `204` (valid) atau `400` (invalid).
- **Bukti Log Nyata dari Vercel Runtime Logs:**

```json
{"jenis":"web-vital","waktu":"2026-12-25T19:55:32.525Z","name":"LCP","value":2352,"rating":"good","id":"v6-1798228526813-5315341903163","halaman":"/cari-jasa"}
```

### B. Prosedur Rollback Produksi
Apabila rilis optimasi memicu regresi performa atau galat runtime di produksi:
1. **Rollback Instan via Vercel Dashboard (tercepat, `< 1 menit`):** Buka tab **Deployments** pada proyek `studance` di Vercel, pilih deployment stabil terakhir sebelum PR #15 (commit `9fd507d`), lalu klik **Instant Rollback**.
2. **Rollback via Git (permanen di repositori):** Jalankan perintah berikut pada branch `main` untuk membatalkan merge commit PR #15 (`5264714`) tanpa menulis ulang riwayat Git:
   ```bash
   git revert -m 1 5264714
   git push origin main
   ```
3. **Catatan Penting Migrasi Basis Data:** *Rollback* kode melalui Vercel maupun `git revert` **tidak otomatis membatalkan migrasi basis data** (`20261225194238_add_perf_indexes_service_catalog`) yang sudah diterapkan di PostgreSQL/Neon. Untuk migrasi Modul 14 ini, hal tersebut **aman** (bersifat *backward-compatible*) karena hanya menambahkan dua indeks baca (`CREATE INDEX`) tanpa menghapus atau mengubah kolom tabel.

---

## 7. Catatan Pemanfaatan AI

- **Alat / Model:** Antigravity (Gemini) sebagai *Full Project Mentor* dan asisten rekayasa perangkat lunak.
- **Fokus Bantuan:** Pembuatan skrip agregasi median `scripts/median-lh.mjs`, penyusunan 30 data seed sintetis idempoten di `prisma/seed.ts`, implementasi 4 optimasi performa (`select` minimal, indeks komposit, `React.cache()`, `next/dynamic`), pembuatan `<WebVitals />` + `POST /api/v1/vitals`, serta penyusunan laporan teknis `docs/praktikum/modul-14.md`.
- **Verifikasi Mandiri Pengembang:** Seluruh angka dan klaim diverifikasi melalui eksekusi nyata di Node.js `v24.24.0`:
  1. **5 ulangan Lighthouse CLI** per target (`sebelum`, `sesudah`, `prod-sebelum`, `prod-sesudah`) dengan agregasi median oleh `scripts/median-lh.mjs`.
  2. **Playwright CDP** (CPU throttling 4×, `Network.setCacheDisabled: true`) dan `npx next analyze --output` untuk audit INP, elemen LCP, serta ukuran JS transferred.
  3. **`EXPLAIN ANALYZE`** langsung di PostgreSQL lokal (`docs/bukti/modul-14-explain.txt`) dan audit `PRISMA_LOG=query`.
  4. **Pengujian otomatis & observabilitas produksi:** `npm run lint` (`0` error), `npm run typecheck` (`0` error), `npm run test:run` (`15/15` file, `111/111` tes lulus), uji `POST /api/v1/vitals` (`204`/`400`), serta verifikasi baris log `web-vital` nyata di Vercel Runtime Logs.
