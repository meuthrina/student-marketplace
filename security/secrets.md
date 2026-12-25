# INVENTARIS SECRETS, PEMINDAIAN GITLEAKS, & LEAST PRIVILEGE DB (LANGKAH S-2 TUGAS 3 KKS)

**Produk:** Studance — Student-Exclusive Freelance & Micro-Project Marketplace  
**Milestone:** `sec-0.3` — Bagian A (Manajemen Secrets & Hak Minimum Basis Data)  
**Acuan:** `docs/arsitektur.md`, `security/risk-register.md` (`R-01`, `R-04`, `R-05`), `security/firewall-rules.md`, `lib/env.ts`, `lib/crypto/key-lifecycle.ts`, `security/config/postgres-least-privilege.sql`, dan `security/gitleaks.json`

> [!CAUTION]
> Dokumen ini **TIDAK PERNAH** memuat nilai rahasia asli. Hanya nama variabel, lokasi simpan, pemegang, *cryptoperiod*, dan prosedur rotasi yang dicatat.

---

## 1. Inventaris Secrets & Kunci Studance

| Nama | Lokasi Simpan | Pemegang | Cryptoperiod | Prosedur Rotasi |
| :--- | :--- | :--- | :--- | :--- |
| **`DATABASE_URL`** | Dev: `.env` (gitignored). Prod: Docker secret `/run/secrets/database_url` (dari `${STUDANCE_SECRETS_DIR:-./security/secrets}/database_url`, ideal `/etc/studance/secrets/` `0600`). | Aplikasi (`app`) via `studance_runtime` | 90–180 hari (atau segera pasca-insiden) | Buat password baru untuk `studance_runtime`, perbarui berkas secret `database_url`, lalu `docker compose up -d --force-recreate app`. |
| **`db_password`** (`POSTGRES_PASSWORD_FILE`) | Prod: Docker secret `/run/secrets/db_password`. | Layanan PostgreSQL (`db`) | 180 hari (atau segera pasca-insiden) | Ubah password role via `ALTER ROLE ... PASSWORD`, perbarui berkas secret, dan sinkronkan `database_url`. |
| **`BETTER_AUTH_SECRET`** | Dev: `.env`. Prod: Docker secret `/run/secrets/better_auth_secret`. | Aplikasi (`app` / `lib/auth/index.ts`) | 90 hari | Hasilkan 32-byte acak baru (`openssl rand -hex 32`), ganti berkas secret, restart `app` (seluruh sesi lama otomatis gugur & pengguna login ulang). |
| **`STUDANCE_MASTER_KEY`** | Dev: `.env`. Prod: Docker secret `/run/secrets/studance_master_key`. | Aplikasi (`app` / HKDF subkunci `proposal-encryption`, `ktm-encryption`, `otp`, `audit`) | 180–365 hari (dengan *key_version*) | Naikkan `key_version` (mis. `v1` → `v2`), enkripsi ulang *Sealed Proposal* & foto KTM lama dengan subkunci baru, simpan kunci lama sementara untuk verifikasi migrasi, lalu hapus aman. |
| **`EMAIL_API_KEY`** | Dev/Prod: `.env` atau `EMAIL_API_KEY_FILE` / `/run/secrets/email_api_key` (opsional saat `disabled`). | Aplikasi (`app` / `lib/eksternal/email.ts`) | 90 hari | Buat API key baru di dasbor vendor (Mailtrap/Brevo/Resend), perbarui secret, restart `app`, lalu cabut key lama. |
| **Kunci Privat `Ed25519`** (`<kid>.pem`) | `security/keys/<kid>.pem` (`0600`, gitignored) atau env `STUDANCE_ED25519_PRIVATE_KEY_PEM`. | Server penandatanganan ACC (`lib/crypto/key-lifecycle.ts`) | 180 hari (rotasi terjadwal) / cabut segera bila bocor | Gunakan tab **Manajemen Kunci Ed25519** di `/admin`: buat `kid` baru (`ACTIVE`), `kid` lama otomatis menjadi `DEACTIVATED` (bukti lama tetap `SAH`). Jika bocor, tandai `REVOKED` dengan `revokedSince`. |
| **Kunci Privat `age` Backup Offline** | Di luar server/VM & di luar Git (mis. USB/brankas offline admin; `backup-key*.txt` masuk `.gitignore`). Di server hanya ada **public key** `backup-recipients.txt`. | Administrator / Pemilik Proyek | 365 hari | Bangkitkan pasangan kunci `age-keygen` baru, perbarui `backup-recipients.txt` di server, buat backup penuh baru, simpan kunci lama secara offline selama retensi 14 hari arsip lama. |
| **Berkas Docker Secrets Lokal** (`security/secrets/*`) | `security/secrets/` (ter-ignore di `.gitignore` & `.dockerignore`); di host produksi ext4 di `/etc/studance/secrets/` (`0600`). | Runtime Docker Compose (`app`, `db`) | Mengikuti masing-masing secret di atas | Dikelola per berkas; tidak pernah di-bake ke image Docker atau di-commit ke Git. |

---

## 2. Hasil Pemindaian Riwayat Penuh `gitleaks git`

- **Perintah:** `gitleaks git -v --report-format json --report-path security/gitleaks.json`
- **Versi Tool:** `gitleaks v8.30.1` (Ubuntu WSL)
- **Cakupan:** **51 commit** (~7,18 MB) dalam **16,6 detik**
- **Laporan Mentah:** [`security/gitleaks.json`](file:///d:/Career%20Database/04%20Projects/Academic/student-marketplace/security/gitleaks.json)
- **Ringkasan Temuan:** **0 kebocoran secret asli**, **2 temuan *false positive***:

| No | Rule ID | File & Baris | Commit | Isi yang Terdeteksi | Evaluasi |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `generic-api-key` | `lib/crypto/key-lifecycle.ts:32` | `432728d` | `export const ED25519_PRIVATE_KEY_ENV = 'STUDANCE_ED25519_PRIVATE_KEY_PEM'` (entropi `4.07`) | **False Positive** — hanya konstanta *nama* environment variable, bukan nilai kunci privat. |
| 2 | `generic-api-key` | `lib/crypto/key-lifecycle.ts:33` | `432728d` | `export const ED25519_PRIVATE_KEY_LEGACY_ENV = 'STUDANCE_ED25519_PRIVATE_KEY'` (entropi `4.07`) | **False Positive** — hanya konstanta *nama* environment variable legacy, bukan nilai rahasia. |

> [!NOTE]
> Tidak ada API key, password, token, maupun kunci privat `.pem`/`age` yang ditemukan di seluruh 51 commit riwayat repositori.

---

## 3. Bukti Uji *Least Privilege* Role PostgreSQL (`studance_runtime`)

Skrip idempoten: [`security/config/postgres-least-privilege.sql`](file:///d:/Career%20Database/04%20Projects/Academic/student-marketplace/security/config/postgres-least-privilege.sql)  
Dijalankan **2 kali berturut-turut** (idempoten) pada container sementara `postgres:17-alpine` di Ubuntu WSL.

| Skenario Uji | Role | Perintah SQL | Hasil Aktual | Status |
| :--- | :--- | :--- | :--- | :---: |
| **Idempotensi Skrip** | `postgres` | Eksekusi `postgres-least-privilege.sql` 2× | Berhasil tanpa galat (`DO`, `REVOKE`, `ALTER SCHEMA`, `GRANT`, `ALTER DEFAULT PRIVILEGES`). | **LULUS** |
| **Uji Positif — Baca** | `studance_runtime` | `SELECT count(*) FROM users;` | `users_before = 2` | **LULUS** |
| **Uji Positif — Tulis** | `studance_runtime` | `INSERT INTO users ...` lalu `SELECT count(*)` | `INSERT 0 1`, `users_after = 3` | **LULUS** |
| **Uji Negatif 1 — DDL `CREATE`** | `studance_runtime` | `CREATE TABLE illegal_table (id int);` | `ERROR: permission denied for schema public` | **LULUS (DITOLAK)** |
| **Uji Negatif 2 — DDL `DROP`** | `studance_runtime` | `DROP TABLE users;` | `ERROR: must be owner of table users` | **LULUS (DITOLAK)** |
