# Dokumen Teknis Modul 11 — Laboratorium Keamanan Aplikasi Web
Nama/NIM : Iman Dwi Satrio / 105224029
Repositori : https://github.com/meuthrina/student-marketplace

---

## 1. Pernyataan Batas Etis dan Lingkungan Uji

- **Pernyataan Batas Etis:** Seluruh pengujian keamanan pada modul ini dilakukan secara eksklusif terhadap aplikasi **Studance** milik sendiri pada lingkungan lokal (`http://localhost:3000`) dengan basis data PostgreSQL Docker lokal. Data yang digunakan seluruhnya bersifat sintetis dengan domain `contoh.test` (memakai ulang akun dari Modul 10: `a@contoh.test` sebagai pemilik proyek dengan peran `PENGGUNA`, dan `mhs@contoh.test` sebagai pengguna lain dengan peran `MAHASISWA`). Apabila di kemudian hari ditemukan celah keamanan pada sistem atau produk pihak lain, penulis berkomitmen menerapkan *responsible disclosure* dengan melaporkan temuan secara etis kepada pemilik sistem tanpa melakukan eksploitasi lanjutan.
- **Versi Lingkungan:**
  - Node.js: `v24.24.0`
  - Next.js: `next@16.5.1` (≥ `16.3.8`)
  - Better Auth: `better-auth@1.7.30`
  - Prisma Client: `@prisma/client@7.10.1`

---

## 2. Matriks Akses dan Uji Akses Tidak Sah

### Ringkasan Matriks Akses (3 Peran)
Kebijakan kontrol akses berbasis peran (RBAC) dan kepemilikan objek pada Studance menerapkan prinsip *Deny by Default* dan *Least Privilege* untuk tiga peran (`PENGGUNA`, `MAHASISWA`, `ADMIN`) sebagaimana didefinisikan pada `lib/otorisasi.ts` dan didokumentasikan lengkap di [../keamanan.md](../keamanan.md).

### Reproduksi dan Mitigasi A01 IDOR (`PATCH /api/v1/projects/[id]`)
Objek uji adalah proyek `cmxsrrg30000098ml5yekc6mr` milik `a@contoh.test` (`PENGGUNA`), sedangkan pelaku uji adalah `mhs@contoh.test` (`MAHASISWA`).

- **Sebelum Perbaikan (`docs/bukti/a01-sebelum.txt`):**
  Saat filter kepemilikan `cakupanProyek(p)` dilepas sementara (`prisma.project.update({ where: { id }, ... })`), pengguna `mhs@contoh.test` berhasil mengubah judul proyek milik `a@contoh.test` dengan status `200 OK`:
  ```text
  HTTP/1.1 200 OK
  Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
  content-type: application/json
  Date: Fri, 18 Dec 2026 09:13:03 GMT
  Connection: keep-alive
  Keep-Alive: timeout=5
  Transfer-Encoding: chunked

  {"data":{"id":"cmxsrrg30000098ml5yekc6mr","title":"Judul Diubah Oleh Mahasiswa Lain (IDOR)","category":"Web Development","description":"Membutuhkan aplikasi web pencatatan peminjaman alat laboratorium berbasis Next.js dan PostgreSQL.","budget":1500000,"deadline":"2027-06-30T23:59:59.000Z","isCampusOnly":false,"campusName":null,"skills":"Next.js, TypeScript, Prisma","status":"OPEN","bidsCount":0,"pemilikId":"YeUVYMFrHxxPTpyVIlDTRcZx9FuD8hJg","createdAt":"2026-12-18T09:11:50.316Z","updatedAt":"2026-12-18T09:13:03.838Z"}}
  ```

- **Sesudah Perbaikan (`docs/bukti/a01-sesudah.txt`):**
  Setelah `PATCH` dikembalikan menggunakan `prisma.project.updateMany({ where: { id, ...cakupanProyek(p) }, data: parsed.data })` dan memanggil `catatKejadian("akses_ditolak", ...)` saat `count === 0`, permintaan `mhs@contoh.test` ditolak dengan `404 Not Found` (`application/problem+json`), sementara pemilik sah `a@contoh.test` tetap memperoleh `200 OK`:
  ```text
  HTTP/1.1 404 Not Found
  Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
  content-type: application/problem+json
  Date: Fri, 18 Dec 2026 09:16:27 GMT
  Connection: keep-alive
  Keep-Alive: timeout=5
  Transfer-Encoding: chunked

  {"type":"about:blank","title":"Not Found","status":404,"detail":"Proyek tidak ditemukan.","instance":"/api/v1/projects/cmxsrrg30000098ml5yekc6mr"}
  ```

- **Hasil Uji Unit Terisolasi (`npm run test:run tests/api/project-idor.test.ts`):**
  - Sebelum perbaikan: `1 failed | 2 passed` (kasus uji IDOR gagal dengan `expected 200 to be 404`).
  - Sesudah perbaikan: `3 passed` (tanpa sesi → `401`, pengguna lain IDOR → `404` dengan `where: { id, pemilikId: "u-mhs" }`, pemilik sah → `200`).

---

## 3. Analisis dan Mitigasi Injection (A05)

### A. SQL Injection pada `GET /api/v1/projects?q=`
- **Kode Rentan Sementara:**
  ```ts
  const rows = await prisma.$queryRawUnsafe(
    `SELECT id, title, category, status, budget FROM "Project" WHERE status = 'OPEN' AND title ILIKE '%${q}%' ORDER BY "createdAt" DESC`
  );
  ```
- **Payload Uji:** `%' OR 1=1 -- `
- **Bukti Sebelum (`docs/bukti/a05-sql-sebelum.txt`):**
  Query mengembalikan seluruh baris tabel `Project`, termasuk proyek berstatus `CLOSED` (`"Proyek Rahasia Tertutup Lab"`) dan `IN_PROGRESS`:
  ```json
  {"data":[...,{"id":"cmxss2b1m000198mloqc0xgnx","title":"Proyek Rahasia Tertutup Lab","category":"Web Development","status":"CLOSED","budget":900000}]}
  ```
- **Kode Perbaikan (`app/api/v1/projects/route.ts`):**
  ```ts
  const parsedQ = z.string().trim().max(50).safeParse(qRaw);
  if (!parsedQ.success) {
    return problem(400, "Bad Request", {
      detail: "Parameter pencarian q maksimal 50 karakter.",
    });
  }
  const rows = await prisma.project.findMany({
    where: {
      status: "OPEN",
      title: { contains: parsedQ.data, mode: "insensitive" },
    },
    select: { id: true, title: true, category: true, status: true, budget: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  ```
- **Bukti Sesudah (`docs/bukti/a05-sql-sesudah.txt`):**
  ```json
  {"data":[]}
  ```

### B. Stored XSS pada Deskripsi Proyek (`/projects/[id]`)
- **Sebelum Perbaikan:**
  Penggunaan `dangerouslySetInnerHTML` pada `components/features/projects/ProjectDetailClient.tsx` menyebabkan payload HTML/JS pada `project.description` dieksekusi oleh browser dan memunculkan dialog `XSS localhost`:

  ![Stored XSS Sebelum Perbaikan](../image/modul-11/ss-01-xss-sebelum.png)

- **Sesudah Perbaikan:**
  `dangerouslySetInnerHTML` dihapus dan diganti dengan escaping bawaan React JSX (`<p className="... whitespace-pre-line">{project.description}</p>`), sehingga payload tampil aman sebagai teks biasa:

  ![Stored XSS Sesudah Perbaikan](../image/modul-11/ss-02-xss-sesudah.png)

- **Verifikasi Kebersihan Kode (`git grep -n "dangerouslySetInnerHTML\|queryRawUnsafe"`):**
  Keluaran kosong (0 kecocokan di seluruh repositori).

---

## 4. Konfigurasi dan Rantai Pasok (A02, A03)

### A. A02 Security Headers & CSP
- **Bukti Sebelum (`docs/bukti/a02-sebelum.txt`):**
  ```text
  HILANG content-security-policy
  HILANG x-content-type-options
  HILANG referrer-policy
  HILANG permissions-policy
  BOCOR x-powered-by: Next.js
  ```
- **Bukti Sesudah (`docs/bukti/a02-sesudah.txt`):**
  ```text
  OK content-security-policy
  OK x-content-type-options
  OK referrer-policy
  OK permissions-policy
  ```
- **Konfigurasi `next.config.ts`:**
  Menambahkan `poweredByHeader: false` dan `async headers()` untuk `source: "/(.*)"` dengan `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, serta `Content-Security-Policy` statis:
  - `default-src 'self'`
  - `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}` (`'unsafe-eval'` hanya aktif saat `NODE_ENV === "development"` untuk mendukung HMR/Fast Refresh Next.js)
  - `style-src 'self' 'unsafe-inline'`
  - `img-src 'self' blob: data:`
  - `object-src 'none'`
  - `base-uri 'self'`
  - `form-action 'self'`
  - `frame-ancestors 'none'`
  CSP statis dipilih dibanding CSP berbasis *nonce* agar dukungan *Cache Components* pada halaman publik Studance tetap berjalan optimal. Header `Strict-Transport-Security` (HSTS) akan ditambahkan pada lapisan HTTPS produksi.
- **Pemeriksaan Secrets:** Hanya `.env.example` yang terlacak di Git, riwayat `git log` untuk `.env*` kosong, dan tidak ada rahasia berawalan `NEXT_PUBLIC_`.

### B. A03 Software Supply Chain
- **Hasil `npm audit --omit=dev --audit-level=high` (`docs/bukti/a03-sebelum.txt` & `docs/bukti/a03-sesudah.txt`):**
  ```text
  found 0 vulnerabilities
  ```
- **Hasil `npm audit signatures`:**
  `559 packages have verified registry signatures` dan `179 packages have verified attestations`.
- **Triase Temuan `npm audit fix` (tanpa `--force`):**
  Terdapat 3 temuan *high* pada *devDependency* `effect <=3.22.0` (`GHSA-7589-6fvf-x4pw`) melalui rantai `@prisma/config` → `prisma`. Opsi `--force` tidak dijalankan karena akan menurunkan versi Prisma ke `6.12.0` (*breaking change*).

---

## 5. Autentikasi dan Log (A07, A09)

### A. A07 Rate Limiting Login
- **Bukti Sebelum (`docs/bukti/a07-sebelum.txt`):** 8 percobaan login gagal beruntun seluruhnya mengembalikan `401`.
- **Bukti Sesudah (`docs/bukti/a07-sesudah.txt`):** 5 percobaan pertama mengembalikan `401`, sedangkan percobaan ke-6 hingga ke-8 ditolak dengan `429`:
  ```text
  401
  401
  401
  401
  401
  429
  429
  429
  ```
- **Pesan Netral:** Untuk email yang tidak terdaftar maupun kata sandi salah, respons tetap seragam: `{"message":"Invalid email or password","code":"INVALID_EMAIL_OR_PASSWORD"}`.
- **Konfigurasi `lib/auth.ts`:** Batas `max: 5` percobaan per `window: 60` detik per IP pada `/sign-in/email` dengan `rateLimit.enabled: true` diterapkan untuk meredam serangan *brute-force* tanpa mengganggu pengguna sah.

### B. A09 Security Logging
- **Bukti Sesudah (`docs/bukti/a09-sesudah.txt`):**
  ```json
  {"waktu":"2026-12-18T09:41:02.288Z","jenis":"login_gagal","data":{"email":"m***@contoh.test","rute":"/sign-in/email"}}
  {"waktu":"2026-12-18T09:16:27.345Z","jenis":"akses_ditolak","data":{"userId":"yah4YIrAhaVzk9BmLpDOXn61mHYPyQk0","projectId":"cmxsrrg30000098ml5yekc6mr","rute":"PATCH /api/v1/projects/[id]"}}
  ```
- **Data yang Dicatat vs. Tidak Dicatat:**
  - *Dicatat:* `waktu` (ISO 8601), `jenis` (`login_gagal` | `akses_ditolak`), `rute`, `userId`, `projectId`, serta `email` yang disamarkan (`samarkanEmail`).
  - *Tidak Dicatat:* kata sandi, hash kata sandi, token sesi, cookie, `BETTER_AUTH_SECRET`, `DATABASE_URL`, dan alamat email lengkap.

---

## 6. Ringkasan Risiko

Ringkasan lengkap 6 kategori (7 kontrol) beserta tautan bukti sebelum dan sesudah tersedia pada tabel risiko di [../keamanan.md](../keamanan.md#tabel-risiko-dan-bukti-keamanan-owasp-top-102025).

**Risiko yang Belum Ditutup & Rencana Tindak Lanjut:**
1. Migrasi ke CSP berbasis *nonce* untuk menghilangkan `'unsafe-inline'` pada `script-src` setelah evaluasi kompatibilitas *Cache Components*.
2. Aktivasi `Strict-Transport-Security` (HSTS) pada lingkungan produksi HTTPS.
3. Penggunaan penyimpanan *rate limit* terdistribusi (mis. Redis) saat aplikasi dijalankan secara multi-instance.
4. Pembaruan mayor `prisma` / `effect` ketika rilis stabil bebas CVE tersedia tanpa *breaking change*.

---

## 7. Catatan Pemanfaatan AI

- **Alat yang Digunakan:** Gemini (mentor praktikum) dan Antigravity IDE (coding agent).
- **Bagian yang Dibantu:** Penyusunan `lib/log-keamanan.ts`, `tests/api/project-idor.test.ts`, `scripts/cek-header.mjs`, reproduksi dan mitigasi A01/A05/A02/A07/A09, pembaruan `docs/keamanan.md`, serta penyusunan draf `docs/praktikum/modul-11.md`.
- **Cara Verifikasi:** Menjalankan langsung `npx tsc --noEmit`, `npm run lint`, `npm run test:run`, `node scripts/cek-header.mjs`, `npm audit`, `git grep`, serta mereproduksi dan memverifikasi seluruh bukti sebelum dan sesudah pada `docs/bukti/` dan browser lokal.
