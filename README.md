# Studance — Dual-Mechanism Student Marketplace

Proyek terintegrasi semester 5 Program Studi Ilmu Komputer, Universitas Pertamina:

1. **Pengembangan Aplikasi Web (`052355`, 3 SKS)**
2. **Kriptografi (`052357`, 2 SKS)**
3. **Keamanan Komputasi dan Siber (`052353`, 3 SKS)**

## Identitas Akademis

- **Nama:** Iman Dwi Satrio
- **NIM:** 105224029
- **Program Studi:** Ilmu Komputer, Universitas Pertamina

---

## Ringkasan Arsitektur & Stack (v2)

Studance adalah _two-sided marketplace_ eksklusif bagi mahasiswa aktif terverifikasi (`.ac.id` / KTM) dengan dua mekanisme transaksi terpisah (**Katalog Jasa** dan **Papan Proyek**) yang seluruhnya dilindungi **Buku Besar Proteksi Dana** dan bukti portofolio bertanda tangan digital.

| Lapisan                                                                                               | Teknologi & Standar Aktif (v2)                                                                                                                                                                                                                                                                                                                                                                      |
| :---------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Runtime & Framework**                                                                               | **Node.js 24 LTS** (container `node:24-alpine`), **Next.js 16.5.1 (App Router + Turbopack)**, **React 19.3**, **TypeScript 5 (strict)**, **Tailwind CSS 4**                                                                                                                                                                                                                                         |
| **Basis Data & ORM**                                                                                  | **PostgreSQL 18** target produksi (dev lokal Docker `127.0.0.1:5433`, volume `postgres:17-alpine`), **Prisma ORM 7.10.1** (`init_studance_v2` + SQL `CHECK` constraints)                                                                                                                                                                                                                            |
| **Autentikasi & RBAC**                                                                                | **Better Auth 1.x** (`/api/auth/[...all]`) dengan _custom password hasher_ **Argon2id** (`@node-rs/argon2`: salt 16B, 19 MiB, t=2, p=1), akun terpadu (`USER`, `ADMIN`, `studentStatus`) tanpa _toggle role_                                                                                                                                                                                        |
| **Kriptografi ([`KEPUTUSAN.md`](./KEPUTUSAN.md) & [`lib/crypto/README.md`](./lib/crypto/README.md))** | **HKDF-SHA256** (4 subkunci terisolasi), **AES-256-GCM** (Proposal Proyek & Foto KTM + AAD), **HMAC-SHA256** (OTP `.ac.id` TTL 15 mnt & rantai audit log `DS2`), **Ed25519** (_Platform-Signed Attestation_ portofolio + siklus hidup kunci `ACTIVE`/`DEACTIVATED`/`REVOKED` & `revokedSince`)                                                                                                      |
| **Validasi & API**                                                                                    | **Zod 4** (`lib/validations/`, `.strict()`, nominal bulat IDR), REST API `/api/v1/**` sesuai `docs/api/openapi.yaml`, galat **RFC 9457** (`application/problem+json` tanpa _stack trace_)                                                                                                                                                                                                           |
| **Keamanan Runtime**                                                                                  | `proxy.ts` (proteksi optimistik 9 rute privat), `lib/env.ts` (validasi env Zod 4 fail-fast), `lib/api/origin.ts` (proteksi CSRF _Same-Origin_ pada 14 handler mutasi), `lib/eksternal/email.ts` (adapter email sandbox timeout 4s + fallback halus), guard DAL server (`requireSession`, `requireRole`, `requireVerifiedStudent`), validasi _magic bytes_, _rate limiter_, `.github/dependabot.yml` |

---

## Peta Rute Kanonikal (Bahasa Indonesia)

- **Publik:** `/` (Beranda), `/cari-jasa`, `/cari-jasa/[id]`, `/cari-proyek`, `/cari-proyek/[id]`, `/cara-kerja`, `/tentang`, `/bantuan`
- **Autentikasi & Aktivasi:** `/masuk`, `/daftar`, `/verifikasi-mahasiswa` (OTP `.ac.id` & unggah foto KTM)
- **Pengguna & Penyedia Jasa:** `/buka-jasa`, `/etalase-saya`, `/posting-proyek`, `/proyek-saya`, `/chat`, `/pesanan`, `/dompet`, `/profil`, `/notifikasi`
- **Administrator:** `/admin` (Validator KTM, Mediator Sengketa, Moderator Listing)

### Kelompok REST API `/api/v1/**`

1. `/api/v1/jasa` (`GET`, `POST`), `/api/v1/jasa/[id]` (`GET`, `PATCH`, `DELETE`), `/api/v1/jasa/[id]/request-scope` (`POST`)
2. `/api/v1/proyek` (`GET`, `POST`), `/api/v1/proyek/[id]` (`GET`, `PATCH`, `DELETE`), `/api/v1/proyek/[id]/proposal` (`POST`)
3. `/api/v1/pesanan` (`POST`), `/api/v1/pesanan/[id]/deliverables` (`PATCH`), `/api/v1/pesanan/[id]/acc` (`PATCH`), `/api/v1/pesanan/[id]/komplain` (`POST`)
4. `/api/v1/dompet` (`GET`), `/api/v1/dompet/withdraw` (`POST`)
5. `/api/v1/verifikasi/otp` (`POST`), `/api/v1/verifikasi/ktm` (`POST`)
6. `/api/v1/portofolio/verifikasi` (`POST`), `/api/v1/portofolio/keys` (`GET` — registri kunci publik `Ed25519` + `fingerprintSha256`)
7. `/api/v1/berkas/[id]` (`GET` — _authorized streaming_ `DS3`)

---

## Struktur Folder Utama

- `app/` — App Router pages, Server Actions (`admin`, `chat`, `etalase-saya`), dan Route Handlers (`api/auth`, `api/v1`)
- `components/` — Komponen UI generik, layout (`Navbar`, `MobileNav`, `Footer`), dan _Client Islands_ per domain
- `lib/` — `db.ts`, `env.ts`, `auth/`, `dal/` (termasuk `jasa-cache.ts`), `ledger/`, `crypto/`, `eksternal/email.ts`, `api/` (`problem.ts`, `origin.ts`, `client-error.ts`), `validations/`
- `prisma/` — `schema.prisma`, `migrations/20261224155549_init_studance_v2/`, `seed.ts`, `jadikan-admin.ts`
- `security/` — Aset, DFD, threat model STRIDE, risk register, `access-test.md`, hardening, SBOM, dan `runtime/`
- `docs/` — `kebutuhan.md`, `arsitektur.md`, `keterlacakan.md`, `keamanan.md`, `api/openapi.yaml`, bukti & arsip praktikum
- `tests/` — Suite Vitest (`validations/`, `security/`, `crypto/`, `eksternal/`, `integration/`, `components/`)
- `e2e/` — Suite Playwright E2E (`global-setup.ts`, `auth.setup.ts`, `alur-inti.spec.ts`, `akses.spec.ts`, `keamanan.spec.ts`)
- `.github/dependabot.yml` — Pembaruan otomatis mingguan dependensi `npm`, `docker`, dan `github-actions` (grouped minor/patch)

---

## Menjalankan & Memverifikasi Secara Lokal

> **Catatan Windows PowerShell + nvm:** Bila default global Node masih `20.x`, aktifkan Node `24.x` hanya untuk sesi terminal saat ini:
>
> ```powershell
> $env:PATH = "$env:NVM_HOME\v24.24.0;$env:PATH"
> node -v
> ```

```bash
# 1. Pasang dependensi
npm install

# 2. Siapkan environment variable dari template (jangan commit .env)
#    Termasuk EMAIL_PROVIDER/EMAIL_API_KEY/EMAIL_FROM/MAILTRAP_INBOX_ID (opsional; default 'disabled')
cp .env.example .env

# 3. Jalankan PostgreSQL lokal via Docker Compose (terikat ke 127.0.0.1:5433)
docker compose up -d db

# 4. Periksa status migrasi, generate client, dan jalankan seed sintetis idempoten
npx prisma migrate status
npx prisma generate
npx tsx prisma/seed.ts

# 5. Terapkan migrasi pada database uji studance_test
npm run db:test

# 6. Jalankan verifikasi lengkap
npx tsc --noEmit          # Target: 0 error
npm run test:run          # Hasil terakhir: 14/14 file test lulus, 85/85 tes Vitest
npm run test:e2e          # Hasil terakhir: 12/12 tes Playwright E2E (dari studance_test bersih)
npm run test:crypto       # Uji regresi kriptografi T1–T2 (lib/crypto/tests/)
npm run build             # Build produksi Next.js 16.5.1 Turbopack
```

---

## Riwayat Tag Milestone

- `v0.1` / `crypto-v0.1` / `sec-0.1` — Tugas 1 (UI & Mock Data, Hashing Dasar, Threat Modeling STRIDE)
- `v0.2` / `crypto-v0.2` / `sec-0.2` — Tugas 2 (CRUD PostgreSQL, AES-256-GCM & HKDF Proposal Vault, Matriks RBAC/ABAC)
- **Target `v0.3` / `sec-0.3` (Arsitektur v2 Aktif)** — Penyatuan penuh ke `init_studance_v2`, Better Auth + Argon2id, Buku Besar Proteksi Dana, Ed25519 + siklus hidup kunci (`crypto-v0.3`), REST API `/api/v1/**` RFC 9457, validasi env + CSRF Same-Origin + email sandbox fallback, Dependabot, **`85` tes Vitest**, dan **`12` tes Playwright E2E**.
