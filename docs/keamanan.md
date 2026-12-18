# Matriks Akses & Kontrol Keamanan Studance

Dokumen ini menjadi rujukan tunggal (*Single Source of Truth*) untuk kebijakan kontrol akses berbasis peran (RBAC) dan kepemilikan objek pada platform **Studance** (Modul 10–12).

## 1. Matriks Akses (`resource:aksi` × Peran)

Prinsip dasar: **Deny by Default** dan **Least Privilege**. Sumber implementasi: `lib/otorisasi.ts`.

| Izin (`resource:aksi`) | Tamu (Tanpa Sesi) | `PENGGUNA` | `MAHASISWA` | `ADMIN` | Kode Penolakan |
| --- | :---: | :---: | :---: | :---: | --- |
| `project:buat` | ❌ | ✅ | ✅ | ✅ | `401` (tanpa sesi) / `403` (tanpa izin) |
| `project:kelola-semua` | ❌ | ❌ | ❌ | ✅ | `401` / `404` (pada objek milik orang lain) |
| `jasa:kelola` | ❌ | ❌ | ✅ | ✅ | `401` / `403` |
| `bid:buat` | ❌ | ❌ | ✅ | ✅ | `401` / `403` |
| `pengguna:lihat` | ❌ | ❌ | ❌ | ✅ | `401` / `403` |
| `pengguna:ubah-peran` | ❌ | ❌ | ❌ | ✅ | `401` / `403` |

## 2. Aturan Kepemilikan Objek (IDOR Prevention)

- Setiap entitas `Project` memiliki kolom opsional `pemilikId` yang berelasi ke `User.id`.
- Proyek hasil *seeding* lama tanpa pemilik (`pemilikId = null`) hanya dapat dikelola oleh `ADMIN`.
- Fungsi `cakupanProyek(p)` pada `lib/otorisasi.ts` mengembalikan:
  - `{}` untuk `ADMIN` (pemilik izin `project:kelola-semua`), sehingga dapat mengakses/mengelola seluruh proyek.
  - `{ pemilikId: p.id }` untuk `PENGGUNA` dan `MAHASISWA`, sehingga kueri `findFirst`, `updateMany`, dan `deleteMany` otomatis tersaring di level basis data.
- **Kode Status Penolakan:**
  - `401 Unauthorized`: Permintaan tidak memiliki sesi valid (`ambilSesi()` mengembalikan `null`).
  - `403 Forbidden`: Pengguna terautentikasi, tetapi perannya tidak memiliki izin pada matriks `IZIN` (misalnya `PENGGUNA` mengakses `GET /api/v1/pengguna`).
  - `404 Not Found`: Proyek tidak ditemukan **atau** berada di luar cakupan kepemilikan pengguna (`count === 0` pada `updateMany`/`deleteMany`). Dipilih `404` alih-alih `403` untuk mencegah *ID enumeration* (konfirmasi keberadaan ID objek milik pengguna lain).

## Tabel Risiko dan Bukti Keamanan (OWASP Top 10:2025)

| Kategori | Ancaman pada Studance | Kontrol | Bukti Sebelum | Bukti Sesudah |
| --- | --- | --- | --- | --- |
| **A01** Broken Access Control | IDOR pada `PATCH /api/v1/projects/[id]` memungkinkan pengguna lain (`MAHASISWA`) mengubah proyek milik `PENGGUNA`. | Pemeriksaan sesi `ambilSesi()` (`401`), filter kepemilikan `cakupanProyek(p)` pada `prisma.project.updateMany`, serta respons `404` (`application/problem+json`) dan pencatatan `akses_ditolak`. | [a01-sebelum.txt](bukti/a01-sebelum.txt) (`200 OK`) | [a01-sesudah.txt](bukti/a01-sesudah.txt) (`404 Not Found`) & [project-idor.test.ts](../tests/api/project-idor.test.ts) (`3 passed`) |
| **A05** Injection (SQL) | SQL Injection pada `GET /api/v1/projects?q=` membocorkan proyek berstatus `CLOSED` dan `IN_PROGRESS` melalui `$queryRawUnsafe`. | Validasi panjang parameter `q` dengan Zod (`max(50)`) dan query builder Prisma terparameter (`prisma.project.findMany`). | [a05-sql-sebelum.txt](bukti/a05-sql-sebelum.txt) | [a05-sql-sesudah.txt](bukti/a05-sql-sesudah.txt) (`{"data":[]}`) |
| **A05** Injection (XSS) | Stored XSS pada `project.description` di `/projects/[id]` mengeksekusi skrip di browser karena `dangerouslySetInnerHTML`. | Menghapus `dangerouslySetInnerHTML` dan merender teks melalui escaping bawaan React JSX + `whitespace-pre-line`. | [ss-01-xss-sebelum.png](praktikum/image/modul-11/ss-01-xss-sebelum.png) | [ss-02-xss-sesudah.png](praktikum/image/modul-11/ss-02-xss-sesudah.png) |
| **A02** Security Misconfiguration | Header keamanan (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) hilang dan `x-powered-by: Next.js` bocor. | Menambahkan `poweredByHeader: false`, CSP statis, dan `headers()` pada `next.config.ts`. | [a02-sebelum.txt](bukti/a02-sebelum.txt) | [a02-sesudah.txt](bukti/a02-sesudah.txt) |
| **A03** Software Supply Chain | Risiko dependensi rentan pada paket produksi dan integritas paket npm. | Audit dependensi produksi (`npm audit --omit=dev --audit-level=high`) dan verifikasi tanda tangan registri (`npm audit signatures`). | [a03-sebelum.txt](bukti/a03-sebelum.txt) (`0 vulnerabilities`) | [a03-sesudah.txt](bukti/a03-sesudah.txt) (`0 vulnerabilities`) |
| **A07** Authentication Failures | Serangan brute-force pada endpoint login `/api/auth/sign-in/email` tanpa pembatasan percobaan. | Mengaktifkan `rateLimit` pada `betterAuth` (`max: 5` per `window: 60` detik untuk `/sign-in/email`) serta pesan galat login netral. | [a07-sebelum.txt](bukti/a07-sebelum.txt) (`8x 401`) | [a07-sesudah.txt](bukti/a07-sesudah.txt) (`5x 401`, `3x 429`) |
| **A09** Security Logging & Alerting | Kegagalan login dan penolakan akses tidak tercatat terstruktur atau berisiko membocorkan kredensial/log injection. | Modul `lib/log-keamanan.ts` (`catatKejadian`, `samarkanEmail`) + `hooks.after` pada `lib/auth.ts` dan handler `PATCH`. | — | [a09-sesudah.txt](bukti/a09-sesudah.txt) |
