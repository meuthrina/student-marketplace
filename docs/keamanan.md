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
