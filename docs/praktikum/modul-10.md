# Dokumen Teknis Modul 10 — Autentikasi dan Otorisasi
Nama/NIM : Iman Dwi Satrio / 105224029
Repositori : https://github.com/meuthrina/student-marketplace
Pustaka : better-auth 1.7.30

---

## 1. Rancangan Autentikasi

- **Metode Masuk & Strategi Sesi:**
  - Menggunakan **Better Auth (`better-auth@1.7.30`)** yang dikonfigurasi pada `lib/auth.ts` dengan metode `emailAndPassword` (`enabled: true`).
  - Strategi sesi berbasis **database** PostgreSQL melalui `prismaAdapter(prisma, { provider: "postgresql" })` dengan 4 tabel standar pada `prisma/schema.prisma`: `user`, `session`, `account`, dan `verification`.
  - Masa berlaku sesi bawaan Better Auth adalah **7 hari (`Max-Age=604800`)**, disimpan dalam cookie `better-auth.session_token` dengan atribut `Path=/; HttpOnly; SameSite=Lax` (serta `Secure` otomatis pada mode produksi/HTTPS).
  - Plugin `nextCookies()` ditempatkan sebagai elemen terakhir pada array `plugins` di `lib/auth.ts` agar cookie sesi dapat disetel langsung dari Server Actions Next.js.

- **Hashing Kata Sandi & Batasan Input:**
  - Better Auth menggunakan algoritma **scrypt** secara bawaan untuk melakukan *hashing* kata sandi sebelum disimpan pada kolom `account.password`.
  - Panjang kata sandi dibatasi secara eksplisit pada `minPasswordLength: 8` dan `maxPasswordLength: 128` karakter.

- **Pembuatan/Kenaikan Akun `ADMIN` & `MAHASISWA` serta Proteksi `role`:**
  - Akun baru yang mendaftar melalui API (`/api/auth/sign-up/email`) atau Server Action (`registerAction`) selalu mendapatkan peran bawaan `"PENGGUNA"`.
  - Pada `lib/auth.ts`, `user.additionalFields.role` dikonfigurasi dengan `type: ["PENGGUNA", "MAHASISWA", "ADMIN"]`, `defaultValue: "PENGGUNA"`, dan **`input: false`**. Pengaturan `input: false` memastikan klien tidak dapat menyisipkan parameter `role` saat registrasi.
  - Pada `app/(auth)/actions.ts`, input formulir divalidasi dengan Zod dan kunci asing (termasuk `role`) di-*strip* sebelum diteruskan ke `auth.api.signUpEmail`.
  - Kenaikan peran ke `MAHASISWA` atau `ADMIN` hanya dapat dilakukan secara lokal oleh operator melalui skrip server `prisma/jadikan-admin.ts` (`npx tsx prisma/jadikan-admin.ts <email> [PENGGUNA|MAHASISWA|ADMIN]`).

---

## 2. Matriks Akses

Rujukan lengkap lintas modul tersedia pada [`docs/keamanan.md`](../keamanan.md).

| Izin (`resource:aksi`) | Tamu | `PENGGUNA` | `MAHASISWA` | `ADMIN` | Penolakan |
| --- | :---: | :---: | :---: | :---: | --- |
| `project:buat` | ❌ | ✅ | ✅ | ✅ | `401` / `403` |
| `project:kelola-semua` | ❌ | ❌ | ❌ | ✅ | `401` / `404` |
| `jasa:kelola` | ❌ | ❌ | ✅ | ✅ | `401` / `403` |
| `bid:buat` | ❌ | ❌ | ✅ | ✅ | `401` / `403` |
| `pengguna:lihat` | ❌ | ❌ | ❌ | ✅ | `401` / `403` |
| `pengguna:ubah-peran` | ❌ | ❌ | ❌ | ✅ | `401` / `403` |

- **Aturan Kepemilikan Objek:**
  - Model `Project` memiliki kolom opsional `pemilikId String?` yang berelasi ke `User.id`. Proyek hasil *seed* lama tanpa pemilik (`pemilikId = null`) hanya dapat dikelola oleh `ADMIN`.
  - Helper `cakupanProyek(p)` pada `lib/otorisasi.ts` mengembalikan `{}` untuk `ADMIN` (pemilik izin `project:kelola-semua`) dan `{ pemilikId: p.id }` untuk peran lainnya.
  - Penolakan: `401 Unauthorized` (tanpa sesi), `403 Forbidden` (peran tidak memiliki izin), dan `404 Not Found` (objek tidak ada atau milik pengguna lain).

---

## 3. Penegakan di Server

| Pintu Masuk | Berkas | Pemeriksaan Sesi | Pemeriksaan Izin & Kepemilikan |
| --- | --- | --- | --- |
| Halaman `/proyek-saya` | `app/proyek-saya/page.tsx` | `sesiWajib()` di dalam `<Suspense>` | `daftarProyekMilik(pengguna)` (`where: cakupanProyek(p)`) |
| Halaman `/admin` | `app/admin/page.tsx` | `sesiWajib()` di dalam `<Suspense>` | `boleh(pengguna, "pengguna:lihat")` (tampil 403 jika ditolak) |
| Server Action Auth | `app/(auth)/actions.ts` | `auth.api.signInEmail`, `signUpEmail`, `signOut` | Validasi Zod, pesan login netral `"Email atau kata sandi salah."`, `redirect()` di luar `try...catch` |
| Server Action Proyek | `app/client/projects/actions.ts` | `ambilSesi()` | `boleh(p, "project:buat")`, `buatProyekMilik`, `ubahProyekMilik`, `hapusProyekMilik` (`cakupanProyek(p)`) |
| `POST /api/v1/projects` | `app/api/v1/projects/route.ts` | `ambilSesi()` (`401`) | `boleh(p, "project:buat")` (`403`), `pemilikId: p.id` dari sesi |
| `PATCH /api/v1/projects/[id]` | `app/api/v1/projects/[id]/route.ts` | `ambilSesi()` (`401`) | `updateMany({ where: { id, ...cakupanProyek(p) } })`, `count === 0` → `404` |
| `DELETE /api/v1/projects/[id]` | `app/api/v1/projects/[id]/route.ts` | `ambilSesi()` (`401`) | `findFirst({ where: { id, ...cakupanProyek(p) } })` → `404` / `409` jika ada bid |
| `GET /api/v1/projects/[id]/bids` | `app/api/v1/projects/[id]/bids/route.ts` | `ambilSesi()` (`401`) | `findFirst({ where: { id, ...cakupanProyek(p) } })` → `404` |
| `GET /api/v1/pengguna` | `app/api/v1/pengguna/route.ts` | `ambilSesi()` (`401`) | `boleh(p, "pengguna:lihat")` (`403`), DTO minimal `{ id, name, email, role }` |

- **Peran `proxy.ts` (Pengalihan Optimistik):**
  - `proxy.ts` menggunakan `getSessionCookie(request)` dari `"better-auth/cookies"` hanya untuk memeriksa **keberadaan** cookie sesi pada rute privat `["/proyek-saya/:path*", "/posting-proyek/:path*", "/admin/:path*"]`.
  - Karena cookie dapat dipalsukan di sisi klien dan merujuk pada risiko bypass middleware seperti **CVE-2025-29927**, `proxy.ts` tidak pernah dijadikan satu-satunya gerbang keamanan.
  - **Hasil Uji Cookie Palsu:** Saat mengirimkan cookie `better-auth.session_token=palsu` ke `/proyek-saya`, `proxy.ts` meneruskan permintaan, tetapi `sesiWajib()` di Server Component memverifikasi token ke PostgreSQL via `auth.api.getSession()`, mendeteksi sesi tidak valid (`null`), dan tetap mengalihkan pengguna ke `/masuk`.

---

## 4. Bukti Uji Akses Tidak Sah

### Tabel Skenario Uji

| Peran / Sesi | Permintaan | Status Diharapkan | Status Aktual |
| --- | --- | :---: | :---: |
| Tanpa sesi (`null`) | `PATCH /api/v1/projects/{id}` (milik `A`) | `401` | `401` |
| `PENGGUNA` (`B`, IDOR) | `PATCH /api/v1/projects/{id}` (milik `A`) | `404` | `404` |
| `MAHASISWA` (`MHS`, bukan pemilik) | `PATCH /api/v1/projects/{id}` (milik `A`) | `404` | `404` |
| `PENGGUNA` (`A`, pemilik) | `PATCH /api/v1/projects/{id}` (milik `A`) | `200` | `200` |
| `ADMIN` | `PATCH /api/v1/projects/{id}` (milik `A`) | `200` | `200` |
| Tanpa sesi (`null`) | `DELETE /api/v1/projects/{id}` (milik `A`) | `401` | `401` |
| `PENGGUNA` (`B`, IDOR) | `DELETE /api/v1/projects/{id}` (milik `A`) | `404` | `404` |
| `PENGGUNA` (`A`, pemilik) | `DELETE /api/v1/projects/{id}` (milik `A`) | `204` | `204` |
| `ADMIN` | `DELETE /api/v1/projects/{id}` (milik `A`) | `204` | `204` |
| Tanpa sesi (`null`) | `GET /api/v1/pengguna` | `401` | `401` |
| `PENGGUNA` (`A`) | `GET /api/v1/pengguna` | `403` | `403` |
| `MAHASISWA` (`MHS`) | `GET /api/v1/pengguna` | `403` | `403` |
| `ADMIN` | `GET /api/v1/pengguna` | `200` | `200` |
| Tanpa sesi (`null`) | Server Action `hapusProyek(id)` | Ditolak (`false`, sisa `1`) | Ditolak (`false`, sisa `1`) |
| `PENGGUNA` (`B`, IDOR) | Server Action `hapusProyek(id)` | Ditolak (`false`, sisa `1`) | Ditolak (`false`, sisa `1`) |
| `PENGGUNA` (`A`, pemilik) | Server Action `hapusProyek(id)` | Berhasil (`true`, sisa `0`) | Berhasil (`true`, sisa `0`) |
| Tamu (injeksi `role`) | `POST /api/auth/sign-up/email` (`"role":"ADMIN"`) | Tersimpan `"PENGGUNA"` | Tersimpan `"PENGGUNA"` |

### Keluaran `npm run test:run` (Setelah Perbaikan `tests/api/projects.test.ts`)

```text
Test Files  5 passed (5)
     Tests  40 passed (40)
```

### Keluaran Uji Regresi IDOR (`cakupanProyek` diubah sementara menjadi `() => ({})`)

```text
Test Files  2 failed (2)
     Tests  4 failed | 12 passed (16)

- PATCH /api/v1/projects/{id} pengguna lain / IDOR (B) -> expected 200 to be 404
- PATCH /api/v1/projects/{id} mahasiswa bukan pemilik (MHS) -> expected 200 to be 404
- DELETE /api/v1/projects/{id} pengguna lain / IDOR (B) -> expected 204 to be 404
- Server Action hapusProyek pengguna lain / IDOR (B) -> expected true to be false
```

### Keluaran `curl.exe -i` `GET /api/v1/pengguna`

```http
# 1. Tanpa sesi -> 401 Unauthorized
HTTP/1.1 401 Unauthorized
Content-Type: application/problem+json

{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Autentikasi diperlukan."}

# 2. PENGGUNA (a@contoh.test, cookie disamarkan) -> 403 Forbidden
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{"type":"about:blank","title":"Forbidden","status":403,"detail":"Anda tidak memiliki izin untuk melihat daftar pengguna."}

# 3. ADMIN (admin@contoh.test, cookie disamarkan) -> 200 OK
HTTP/1.1 200 OK
Content-Type: application/json

{"data":[{"id":"...","name":"Admin","email":"admin@contoh.test","role":"ADMIN"}]}
```

### Keluaran Uji Injeksi `POST /api/auth/sign-up/email` dengan `"role":"ADMIN"`

```http
HTTP/1.1 200 OK
Set-Cookie: better-auth.session_token=<REDACTED>; Path=/; HttpOnly; SameSite=Lax
Content-Type: application/json

{"token":"<REDACTED>","user":{"id":"...","email":"penyusup@contoh.test","name":"Penyusup","role":"PENGGUNA",...}}
```

---

## 5. Keputusan Teknis

- **Pemilihan Better Auth 1.7.30 dibanding Auth.js v5:**
  - Better Auth 1.7.30 merupakan rilis stabil (bukan beta), mendukung Prisma 7 (`@prisma/adapter-pg`) secara langsung, menyediakan `nextCookies()` untuk Server Actions Next.js, mendukung *session revocation* di basis data PostgreSQL, menggunakan *hashing* `scrypt` bawaan, serta memiliki opsi `input: false` pada `additionalFields.role` untuk mencegah *mass assignment*.
  - Konsekuensinya, seluruh rute `/api/auth/[...all]` dan skema `User`/`Session`/`Account`/`Verification` mengikuti konvensi Better Auth.

- **Pemilihan `404 Not Found` dibanding `403 Forbidden` untuk Objek Milik Pengguna Lain:**
  - Mengembalikan `404` saat `cakupanProyek(p)` tidak cocok (`count === 0`) mencegah *ID enumeration* (penyerang tidak dapat mengetahui apakah suatu `id` proyek benar-benar ada di sistem atau tidak), sekaligus menjaga agar penyaringan kepemilikan terjadi langsung di level kueri `where` basis data.

---

## 6. Kendala dan Penyelesaian

- **Foreign Key Constraint `Project_pemilikId_fkey` pada `tests/api/projects.test.ts`:**
  - Saat `POST /api/v1/projects` mulai mewajibkan `pemilikId` dari sesi, tes lama gagal karena tabel `user` kosong setelah pembersihan `beforeEach`. Diatasi dengan menambahkan `prisma.user.upsert` untuk akun `ADMIN` uji pada `beforeEach`.
- **Galat Tipe `Property 'user' does not exist on type 'PrismaClient'`:**
  - Terjadi pada Prisma 7 setelah memperbarui `prisma/schema.prisma` sebelum `npx prisma generate` dijalankan. Diatasi dengan menjalankan `npx prisma migrate dev` dan `npx prisma generate` secara eksplisit di terminal Node v24.

---

## 7. Catatan Pemanfaatan AI

- **Alat:** Gemini (mentor praktikum) dan Antigravity IDE (coding agent).
- **Bagian yang Dibantu:** Konfigurasi Better Auth & skema Prisma, implementasi `lib/otorisasi.ts`, `lib/dal.ts`, `proxy.ts`, proteksi Server Action & Route Handler v1, pembuatan 16 uji akses tidak sah Vitest, penyusunan `docs/keamanan.md`, serta draf `docs/praktikum/modul-10.md`.
- **Cara Verifikasi:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run test:run` (40/40 lulus), uji regresi IDOR (`cakupanProyek` dilepas sementara → 4 uji gagal), uji `curl.exe -i` (`401`/`403`/`200`), uji injeksi `role=ADMIN`, dan uji cookie palsu pada `/proyek-saya`.
