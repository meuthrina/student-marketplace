# Dokumen Teknis Modul 9 — Konsumsi Layanan dan Pengujian API

**Nama/NIM** : Iman Dwi Satrio / 105224029  
**Repositori** : https://github.com/meuthrina/student-marketplace  
**Mata Kuliah**: Praktikum Pengembangan Aplikasi Web (052356) — Pekan 10

---

## 1. Layanan Eksternal

### A. Profil Layanan Eksternal (Adaptasi Domain Studance)

Sebagai adaptasi dari contoh Open-Meteo (`/api/v1/cuaca`) pada panduan modul agar relevan langsung dengan domain **Studance** (Student Freelance Marketplace), aplikasi mengonsumsi layanan kurs valuta asing untuk menampilkan kurs referensi estimasi anggaran proyek **USD ke IDR**:

- **Nama layanan:** Frankfurter Exchange Rate API
- **URL dokumentasi resmi:** https://frankfurter.dev/
- **Endpoint yang dipanggil:** `https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR`
- **Data yang diambil:** `base` (`"USD"`), `date` (tanggal pembaruan kurs ECB), dan `rates.IDR` (nilai tukar numerik positif), kemudian dipetakan di server menjadi objek bersih `{ base, target: "IDR", kursIdr, tanggal }`.
- **Ketentuan pemakaian:** Gratis dan *open-source* berbasis data publik European Central Bank (ECB), tidak memerlukan kunci API, dan tidak menerapkan batas kuota ketat untuk penggunaan wajar (*non-abusive*).

### B. Variabel Lingkungan, `.env.example`, dan Proteksi Server-Only

Seluruh variabel lingkungan layanan eksternal dan basis data ditulis **tanpa awalan `NEXT_PUBLIC_`** sehingga hanya tersedia di lingkungan server (`process.env`) dan tidak pernah masuk ke bundel JavaScript peramban:

- `DATABASE_URL` — string koneksi PostgreSQL (berbeda antara `.env` pengembangan dan `.env.test` pengujian `studance_test`).
- `KURS_API_URL` — alamat endpoint Frankfurter API (diarahkan ke domain `.invalid` pada `.env.test` dan pengujian simulasi gagal).
- `KURS_API_KEY` — opsional, disiapkan apabila suatu saat beralih ke penyedia kurs berkunci.

Isi aktual `.env.example` (hanya nama variabel, tanpa nilai rahasia):

```env
DATABASE_URL=
KURS_API_URL=
# Opsional jika suatu saat beralih ke penyedia kurs berkunci:
KURS_API_KEY=
```

Pada `.gitignore`, ditambahkan baris pengecualian `!.env.example` tepat di bawah aturan `.env*` agar `.env.example` ikut ter-commit ke repositori sementara `.env`, `.env.local`, dan `.env.test` tetap terabaikan. Selain itu, berkas `lib/eksternal/kurs.ts` mengimpor `"server-only"` pada baris pertama sehingga build Next.js akan langsung gagal apabila modul tersebut tidak sengaja diimpor oleh Client Component.

### C. Batas Waktu, Validasi Respons, dan Fallback

Fungsi `ambilKurs()` pada `lib/eksternal/kurs.ts` tidak pernah melempar galat ke pemanggil. Seluruh skenario kegagalan dicatat pada log server dan mengembalikan `null`:

| Jenis Kegagalan | Gejala pada Kode | Penanganan di `lib/eksternal/kurs.ts` | Tanggapan Endpoint & UI |
| :--- | :--- | :--- | :--- |
| Layanan tidak menjawab (> 3 detik) | `fetch()` ditolak dengan `TimeoutError` melalui `AbortSignal.timeout(3000)` | Tangkap di `catch`, catat `console.error("kurs: gagal", name)`, kembalikan `null` | `GET /api/v1/kurs` -> `503` Problem Details; `KartuKurs` -> banner `role="status"` |
| Status `429` atau `5xx` | `res.ok` bernilai `false` | Catat `console.error("kurs: status", res.status)`, kembalikan `null` | `GET /api/v1/kurs` -> `503` Problem Details; `KartuKurs` -> banner `role="status"` |
| Format JSON respons berubah | `SkemaKurs.safeParse(...)` gagal (`!hasil.success`) | Catat `console.error("kurs: format respons berubah")`, kembalikan `null` | `GET /api/v1/kurs` -> `503` Problem Details; `KartuKurs` -> banner `role="status"` |
| Jaringan atau DNS gagal | `fetch()` ditolak dengan `TypeError` | Tangkap di `catch`, catat `console.error("kurs: gagal", name)`, kembalikan `null` | `GET /api/v1/kurs` -> `503` Problem Details; `KartuKurs` -> banner `role="status"` |

### D. Keluaran Aktual `curl.exe -i http://localhost:3000/api/v1/kurs`

**1. Kondisi Normal (`200 OK` dengan `Cache-Control: no-store`):**

```http
HTTP/1.1 200 OK
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
cache-control: no-store
content-type: application/json
Date: Wed, 09 Dec 2026 17:31:50 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"base":"USD","target":"IDR","kursIdr":18375,"tanggal":"2026-12-09"}
```

**2. Kondisi Gagal (`503 Service Unavailable` RFC 9457 — simulasi `KURS_API_URL=https://api.frankfurter.invalid/v1/latest`):**

```http
HTTP/1.1 503 Service Unavailable
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
content-type: application/problem+json
Date: Wed, 09 Dec 2026 17:33:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan kurs referensi belum dapat dihubungi. Coba lagi beberapa saat."}
```

---

## 2. Strategi Cache

### A. Konfigurasi `next.config.ts` (Cache Components)

Next.js `16.4.1` mendukung opsi `cacheComponents` dan `partialPrefetching` secara langsung di tingkat teratas `NextConfig`. Berikut isi aktual `next.config.ts`:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: '/tentang',
        destination: '/about',
      },
    ];
  },
};

export default nextConfig;
```

### B. Klasifikasi Data Bersama vs Data per Pengguna

| Data Produk Studance | Kategori | Direktif & Profil `cacheLife` | Nama `cacheTag` | Fungsi Pembatalan / Penanganan |
| :--- | :--- | :--- | :--- | :--- |
| Daftar proyek publik berstatus `OPEN` (`lib/layanan/projects.ts` -> `daftarProyekPublik()`) | **Data Bersama** (sama untuk semua pengunjung) | `"use cache"` + `cacheLife("hours")` | `"projects"` | `revalidateTag("projects", "max")` setelah mutasi `POST`, `PATCH`, dan `DELETE` berhasil di `/api/v1/projects` dan `/api/v1/projects/[id]` |
| Kurs referensi USD/IDR (`components/features/projects/KartuKurs.tsx` & `GET /api/v1/kurs`) | **Data Bersama (Realtime / Dinamis)** | Tidak di-cache (`Cache-Control: no-store` pada API) | — | Dibaca saat permintaan di dalam `<Suspense>` tersendiri agar kurs aktual dan tidak menghambat kerangka halaman |
| Parameter pencarian/filter URL (`searchParams` pada `/projects`) | **Konteks Permintaan** | Tidak di-cache | — | Dibungkus `<Suspense>` (`ProjectsCatalog`) agar tidak memicu peringatan `blocking-route` |
| Data sesi/cookie, dasbor klien (`/client`), profil privat, dan penawaran pribadi mahasiswa | **Data per Pengguna** | **Dilarang masuk `"use cache"`** | — | Dirender dinamis per permintaan di dalam `<Suspense>` untuk mencegah kebocoran data lintas pengguna |

### C. Hasil Pengamatan Stempel Waktu Cache pada `/projects`

Pengamatan dilakukan pada halaman `http://localhost:3000/projects` terhadap stempel waktu `"Data diambil pukul ... WIB"` dan entitas `seed-proj-005` sebelum serta sesudah `PATCH /api/v1/projects/seed-proj-005`:

| Tahap Pengamatan | Sesi Mount | Tampilan Stempel Waktu | Judul `seed-proj-005` yang Tampil | Perilaku Cache |
| :--- | :--- | :--- | :--- | :--- |
| 1. Kunjungan awal `/projects` | `12:42:25 AM` | `Data diambil pukul 00.42.15 WIB` | `Portal Landing Page Komunitas Pengembang Kampus` | **Cache MISS** -> mengambil data dari PostgreSQL lalu menyimpan entri cache `"projects"` |
| 2. Muat ulang ke-1 | `12:42:58 AM` | `Data diambil pukul 00.42.15 WIB` | `Portal Landing Page Komunitas Pengembang Kampus` | **Cache HIT** -> stempel waktu tidak berubah |
| 3. Muat ulang ke-2 | `12:43:03 AM` | `Data diambil pukul 00.42.15 WIB` | `Portal Landing Page Komunitas Pengembang Kampus` | **Cache HIT** -> stempel waktu tetap identik |
| 4. Setelah `PATCH /api/v1/projects/seed-proj-005` (`200 OK`, memanggil `revalidateTag("projects", "max")`) + muat ulang | `12:47:23 AM` | `Data diambil pukul 00.47.20 WIB` | `Portal Landing Page Komunitas Pengembang Kampus (diperbarui)` | Muat ulang pertama memicu pembaruan latar belakang (*stale-while-revalidate*), lalu muat ulang berikutnya menampilkan stempel waktu dan judul baru |

---

## 3. Kondisi Antarmuka

### A. Kondisi Memuat (`app/projects/(catalog)/loading.tsx`)

Halaman skeleton `loading.tsx` menggunakan atribut aksesibilitas `aria-busy="true"` serta teks pembaca layar `<p className="sr-only">Memuat katalog proyek...</p>`, dengan kerangka `animate-pulse` yang menyerupai header, kartu kurs, tab filter cakupan, dan grid 2 kolom kartu proyek.

![Kondisi Memuat Katalog Proyek](./image/modul-09/ss-01-loading.png)

### B. Kondisi Sebagian / Partial State (`components/features/projects/KartuKurs.tsx`)

Saat `KURS_API_URL` diarahkan ke `https://api.frankfurter.invalid/v1/latest`, fungsi `ambilKurs()` menangkap `TypeError` dan mengembalikan `null`. Komponen `KartuKurs` yang terisolasi dalam `<Suspense>` terpisah menampilkan banner peringatan beratribut `role="status"` (*"Data kurs referensi USD/IDR belum tersedia. Katalog proyek tetap dapat digunakan."*), sementara seluruh daftar proyek di bawahnya tetap tampil dan dapat digunakan secara penuh.

![Kondisi Sebagian Layanan Kurs Gagal](./image/modul-09/ss-02-partial-kurs-gagal.png)

### C. Kondisi Galat (`app/projects/(catalog)/error.tsx`)

Saat galat tak terduga dilempar pada segmen katalog, batas galat Client Component (`"use client"`) menangkapnya dan menampilkan kontainer `role="alert"` tanpa membocorkan detail teknis server ke antarmuka (hanya mencatat `console.error("galat katalog proyek", error.digest)`). Tombol **"Coba lagi"** memanggil `retry()` (resmi didukung pada tipe `ErrorInfo` Next.js `16.4.1`) untuk mengambil ulang data dan merender ulang segmen.

![Kondisi Galat Error Boundary Katalog](./image/modul-09/ss-03-error-boundary.png)

---

## 4. Pengujian API

### A. Matriks Pengujian Otomatis Vitest (24 Kasus Uji, 7 Endpoint)

Seluruh status harapan dan header diturunkan langsung dari kontrak `docs/api/openapi.yaml`. Pengujian integrasi berjalan pada basis data terpisah `studance_test` dengan guard keamanan `process.env.DATABASE_URL?.includes("studance_test")` pada setiap `beforeEach`.

| No | Berkas Uji | Endpoint / Unit | Skenario Uji | Status / Nilai Harapan (`openapi.yaml`) | Hasil |
| :-: | :--- | :--- | :--- | :--- | :-: |
| 1 | `projects.test.ts` | `GET /api/v1/projects` | Ambil daftar proyek + metadata paginasi | `200`, `data` (2 item), `meta` `{halaman:1, batas:10, total:2}` | Lulus |
| 2 | `projects.test.ts` | `GET /api/v1/projects` | Filter `?kategori=Web%20Development` | `200`, hanya proyek kategori `Web Development` | Lulus |
| 3 | `projects.test.ts` | `GET /api/v1/projects` | Parameter `?batas=500` (> 50) | `400`, `application/problem+json` | Lulus |
| 4 | `projects.test.ts` | `POST /api/v1/projects` | Buat proyek baru dengan JSON valid | `201`, header `Location`, `revalidateTag("projects", "max")` | Lulus |
| 5 | `projects.test.ts` | `POST /api/v1/projects` | Body JSON rusak (`"{rusak"`) | `400`, `application/problem+json`, `revalidateTag` tidak dipanggil | Lulus |
| 6 | `projects.test.ts` | `POST /api/v1/projects` | Judul kosong / terlalu pendek | `422`, `application/problem+json`, `revalidateTag` tidak dipanggil | Lulus |
| 7 | `projects.test.ts` | `POST /api/v1/projects` | Kategori di luar enum valid (`"Blockchain"`) | `422`, `application/problem+json`, `revalidateTag` tidak dipanggil | Lulus |
| 8 | `projects-id.test.ts` | `GET /api/v1/projects/{id}` | ID proyek yang ada | `200`, `data.id` sesuai | Lulus |
| 9 | `projects-id.test.ts` | `GET /api/v1/projects/{id}` | Format ID tidak valid (`"abc"`) | `400`, `application/problem+json` | Lulus |
| 10 | `projects-id.test.ts` | `GET /api/v1/projects/{id}` | ID valid tidak ditemukan (`cm3x9tidakada...`) | `404`, `application/problem+json` | Lulus |
| 11 | `projects-id.test.ts` | `PATCH /api/v1/projects/{id}` | Perbarui `budget` dengan payload valid | `200`, `budget` terbarui, `revalidateTag("projects", "max")` | Lulus |
| 12 | `projects-id.test.ts` | `PATCH /api/v1/projects/{id}` | Body kosong `{}` | `422`, `application/problem+json`, `revalidateTag` tidak dipanggil | Lulus |
| 13 | `projects-id.test.ts` | `DELETE /api/v1/projects/{id}` | Hapus proyek tanpa bid, lalu `GET` ulang | `204`, `revalidateTag("projects", "max")`, `GET` ulang `404` | Lulus |
| 14 | `projects-id.test.ts` | `DELETE /api/v1/projects/{id}` | Hapus ID yang tidak ditemukan | `404`, `revalidateTag` tidak dipanggil | Lulus |
| 15 | `projects-id.test.ts` | `DELETE /api/v1/projects/{id}` | Hapus proyek yang masih memiliki bid | `409`, `application/problem+json`, `revalidateTag` tidak dipanggil | Lulus |
| 16 | `projects-id.test.ts` | `GET /api/v1/projects/{id}/bids` | Ambil daftar bid proyek yang ada | `200`, `data` berisi 1 bid terkait | Lulus |
| 17 | `projects-id.test.ts` | `GET /api/v1/projects/{id}/bids` | Ambil bid untuk ID proyek tidak ada | `404`, `application/problem+json` | Lulus |
| 18 | `kurs.test.ts` | `ambilKurs()` (`fetch` tiruan) | Respons Frankfurter JSON valid | Objek `Kurs`, URL memuat `base=USD` & `symbols=IDR` | Lulus |
| 19 | `kurs.test.ts` | `ambilKurs()` (`fetch` tiruan) | Layanan membalas status `503` | `null` | Lulus |
| 20 | `kurs.test.ts` | `ambilKurs()` (`fetch` tiruan) | Format JSON respons berubah (`IDR` string) | `null` | Lulus |
| 21 | `kurs.test.ts` | `ambilKurs()` (`fetch` tiruan) | Waktu tunggu habis (`TimeoutError`) | `null` | Lulus |
| 22 | `kurs.test.ts` | `ambilKurs()` (`fetch` tiruan) | Jaringan/DNS gagal (`TypeError`) | `null` | Lulus |
| 23 | `api/kurs.test.ts` | `GET /api/v1/kurs` | `ambilKurs` mengembalikan data valid | `200`, `Cache-Control: no-store`, body sesuai `Kurs` | Lulus |
| 24 | `api/kurs.test.ts` | `GET /api/v1/kurs` | `ambilKurs` mengembalikan `null` | `503`, `application/problem+json` | Lulus |

### B. Keluaran Aktual Pengujian Vitest dan Lint OpenAPI

**1. Keluaran Vitest (4 berkas uji, 24/24 uji lulus):**

```text
PS D:\Career Database\04 Projects\Academic\student-marketplace> npm run test

> student-marketplace@0.1.0 test
> vitest

 DEV  v5.1.2 D:/Career Database/04 Projects/Academic/student-marketplace

 ✓ tests/api/projects-id.test.ts (10 tests) 764ms
 ✓ tests/api/projects.test.ts (7 tests) 401ms
stderr | tests/eksternal/kurs.test.ts > ambilKurs dengan fetch tiruan > mengembalikan null bila layanan membalas status 503
kurs: status 503
stderr | tests/eksternal/kurs.test.ts > ambilKurs dengan fetch tiruan > mengembalikan null bila format JSON respons berubah
kurs: format respons berubah
stderr | tests/eksternal/kurs.test.ts > ambilKurs dengan fetch tiruan > mengembalikan null bila waktu tunggu habis (TimeoutError)
kurs: gagal TimeoutError
stderr | tests/eksternal/kurs.test.ts > ambilKurs dengan fetch tiruan > mengembalikan null bila jaringan atau DNS gagal (TypeError)
kurs: gagal TypeError

 ✓ tests/eksternal/kurs.test.ts (5 tests) 36ms
 ✓ tests/api/kurs.test.ts (2 tests) 31ms

 Test Files  4 passed (4)
      Tests  24 passed (24)
   Start at  01:25:28
   Duration  5.83s (import 51%, tests 27%, transform 21%, worker 1%)
```

**2. Keluaran Lint OpenAPI (`npx @redocly/cli lint docs/api/openapi.yaml`):**

```text
validating docs\api\openapi.yaml...
[1] docs\api\openapi.yaml:197:7 at #/paths/~1kurs/get/responses

Operation must have at least one `4XX` response.

docs\api\openapi.yaml: validated in 97ms

Woohoo! Your API description is valid. 🎉
You have 1 warning.
```

> **Catatan:** 0 error. Satu peringatan `operation-4xx-response` pada `GET /kurs` bersifat wajar karena endpoint tersebut tidak menerima parameter masukan dari klien dan sesuai spesifikasi hanya mengembalikan `200` atau `503`.

### C. Tautan Koleksi Postman yang Diperbarui

Koleksi Postman v2.1 untuk seluruh 7 endpoint v1 (termasuk `GET /kurs` 200 & 503 serta skrip asersi `pm.test`) tersimpan di repositori:
- [docs/api/studance-api-v1.postman_collection.json](../api/studance-api-v1.postman_collection.json)

### D. Pemeriksaan Mutu Uji (Uji Mutasi)

Untuk membuktikan bahwa asersi uji benar-benar mendeteksi regresi kode (bukan *false positive*), dilakukan uji mutasi sesuai langkah Bagian 5.3 Modul 9:
1. **Mutasi sementara:** Mengubah kode status pada `galatValidasi()` di `lib/api/problem.ts` dari `422` menjadi `400`.
2. **Eksekusi `npm run test:run` saat kode dirusak:** Kasus uji `POST /api/v1/projects menolak masukan salah > judul kosong atau terlalu pendek`, `kategori di luar pilihan valid`, serta `PATCH 422 Problem Details untuk body kosong` langsung gagal dengan galat asersi `AssertionError: expected 400 to be 422`.
3. **Pemulihan kode:** Mengembalikan status `galatValidasi()` ke `422` dan menjalankan ulang Vitest -> seluruh **24/24 uji kembali lulus**.

---

## 5. Keputusan Teknis

1. **Pemisahan Data Bersama vs Data per Pengguna:**
   Cache merupakan keputusan keamanan, bukan sekadar performa. Hanya data yang identik bagi seluruh pengunjung—yaitu daftar proyek terbuka pada `daftarProyekPublik()`—yang diberi direktif `"use cache"`. Data yang bergantung pada identitas pengguna (sesi/cookie, dasbor klien, penawaran pribadi) serta data yang berubah cepat (`KartuKurs` / `GET /api/v1/kurs`) sengaja tidak dimasukkan ke cache bersama agar tidak terjadi kebocoran data lintas pengguna maupun penyajian nilai tukar usang.
2. **Pemilihan Profil `cacheLife("hours")`:**
   Katalog proyek kampus tidak berubah setiap detik, sehingga profil `"hours"` (*stale* 5 menit, *revalidate* 1 jam, *expire* 1 hari) menekan beban kueri PostgreSQL secara signifikan tanpa mengorbankan kesegaran data karena setiap mutasi API segera membatalkan tag `"projects"`.
3. **Pemilihan `revalidateTag("projects", "max")` dibanding `{ expire: 0 }` atau `updateTag`:**
   `updateTag` hanya tersedia di dalam Server Action dan tidak dapat dipanggil dari Route Handler. Di antara dua opsi Route Handler, `revalidateTag("projects", "max")` dipilih karena menerapkan pola *stale-while-revalidate* (RFC 9111): respons pertama setelah mutasi tetap cepat bagi pengguna sambil menyegarkan cache di latar belakang, sebagaimana terverifikasi pada pengamatan stempel waktu `00.42.15 WIB` -> `00.47.20 WIB`. Bentuk satu argumen `revalidateTag("projects")` tidak digunakan karena telah usang (*deprecated*) di Next.js 16.
4. **Pemilihan Teknik Tiruan (`vi.stubGlobal` vs `vi.mock`):**
   - `vi.stubGlobal("fetch", vi.fn(...))` dipakai pada `tests/eksternal/kurs.test.ts` agar kode asli `ambilKurs()` (pembangunan URL, pemeriksaan `res.ok`, validasi Zod `SkemaKurs`, dan penanganan `TimeoutError`/`TypeError`) benar-benar dieksekusi tanpa menyentuh jaringan eksternal.
   - `vi.mock("@/lib/eksternal/kurs")` dipakai pada `tests/api/kurs.test.ts` untuk memisahkan pengujian kontrak HTTP Route Handler `GET /api/v1/kurs` (`200 no-store` dan `503 application/problem+json`) dari detail implementasi `fetch`.
   - `vi.mock("next/cache")` dipakai untuk menyediakan tiruan `revalidateTag`, `cacheLife`, dan `cacheTag` di luar runtime Next.js sekaligus membuktikan secara deterministik bahwa `revalidateTag("projects", "max")` hanya dipanggil setelah mutasi valid.
   - `vi.mock("server-only", () => ({}))` dipakai karena `lib/prisma.ts` dan `lib/eksternal/kurs.ts` mengimpor `"server-only"` yang melempar galat di lingkungan uji Node biasa.

---

## 6. Kendala dan Penyelesaian

1. **Galat Impor `server-only` pada Uji Integrasi Prisma:**
   `lib/prisma.ts` mengimpor `"server-only"` sebagai lapisan keamanan produksi. Saat berkas uji Vitest mengimpor Route Handler yang bergantung pada `@/lib/prisma`, paket tersebut melempar galat lingkungan non-server Next.js. **Solusi:** Menambahkan `vi.mock("server-only", () => ({}))` sebelum impor handler pada `tests/api/projects.test.ts`, `tests/api/projects-id.test.ts`, dan `tests/eksternal/kurs.test.ts`.
2. **Integritas Referensial `onDelete: Restrict` saat Pembersihan Data Uji:**
   Relasi `Bid.project` menggunakan `onDelete: Restrict`, sehingga memanggil `prisma.project.deleteMany()` secara langsung gagal bila masih terdapat baris pada tabel `Bid`. **Solusi:** Menghapus tabel anak lebih dulu (`await prisma.bid.deleteMany(); await prisma.project.deleteMany();`) di dalam `beforeEach`, disertai guard keamanan `DATABASE_URL?.includes("studance_test")`.
3. **Perbedaan Versi Node.js Lokal (`v20` vs `v24 LTS`) untuk Vitest 5:**
   Vitest 5 memerlukan Node.js `>=22.12`. Eksekusi pengujian dilakukan pada terminal Node.js 24 LTS sehingga seluruh 24 uji berjalan mulus dalam 5,83 detik.

---

## 7. Catatan Pemanfaatan AI

- **Alat yang Digunakan:** Antigravity IDE dengan asisten AI Gemini (peran *Lead Architect & Project Mentor*).
- **Perintah Utama & Bagian yang Dibantu:**
  - **Bagian 1:** Penyusunan `.env.example`, pengecualian `!.env.example` di `.gitignore`, modul `lib/eksternal/kurs.ts`, Route Handler `app/api/v1/kurs/route.ts`, dan pembaruan kontrak `docs/api/openapi.yaml`.
  - **Bagian 2:** Pembuatan fungsi cache `lib/layanan/projects.ts` (`daftarProyekPublik`), integrasi ke `app/projects/(catalog)/page.tsx`, dan penambahan `revalidateTag("projects", "max")` pada `POST`, `PATCH`, dan `DELETE`.
  - **Bagian 3:** Pembuatan `components/features/projects/KartuKurs.tsx`, pembaruan skeleton `app/projects/(catalog)/loading.tsx`, dan pembuatan `app/projects/(catalog)/error.tsx` dengan `retry()`.
  - **Bagian 4 & 5:** Konfigurasi `vitest.config.mts`, skrip `package.json`, 4 berkas uji otomatis (`24` kasus uji), koleksi Postman `docs/api/studance-api-v1.postman_collection.json`, serta penyusunan Dokumen Teknis `docs/praktikum/modul-09.md`.
- **Cara Verifikasi Mandiri oleh Pengembang:**
  1. Memeriksa kompilasi tipe dan linter di setiap tahap: `npx tsc --noEmit` (0 error) dan `npm run lint` (0 error).
  2. Memvalidasi spesifikasi OpenAPI: `npx @redocly/cli lint docs/api/openapi.yaml` (valid, 0 error).
  3. Menguji langsung `curl.exe -i http://localhost:3000/api/v1/kurs` untuk kondisi `200 OK` dan simulasi `.invalid` (`503 Service Unavailable`).
  4. Mengamati langsung stempel waktu `"Data diambil pukul ... WIB"` di `/projects` sebelum dan sesudah `PATCH /api/v1/projects/seed-proj-005` serta mengambil tangkapan layar ketiga kondisi antarmuka (`loading`, `partial`, `error`).
  5. Menjalankan seluruh suite pengujian otomatis Vitest pada basis data `studance_test` (`npm run test`: **4 test files passed, 24 tests passed**) serta memastikan data pada basis data pengembangan tidak berubah.
