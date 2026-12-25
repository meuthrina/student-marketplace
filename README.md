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

Studance adalah *two-sided marketplace* eksklusif bagi mahasiswa aktif terverifikasi (`.ac.id` / KTM) dengan dua mekanisme transaksi terpisah (**Katalog Jasa** dan **Papan Proyek**) yang seluruhnya dilindungi **Buku Besar Proteksi Dana** dan bukti portofolio bertanda tangan digital.

| Lapisan | Teknologi & Standar Aktif (v2) |
| :--- | :--- |
| **Runtime & Framework** | **Node.js 24 LTS** (container `node:24-alpine`), **Next.js 16.5.1 (App Router + Turbopack)**, **React 19.3**, **TypeScript 5 (strict)**, **Tailwind CSS 4** |
| **Basis Data & ORM** | **PostgreSQL 18** target produksi (dev lokal Docker `127.0.0.1:5433`, volume `postgres:17-alpine`), **Prisma ORM 7.10.1** (`init_studance_v2` + SQL `CHECK` constraints) |
| **Autentikasi & RBAC** | **Better Auth 1.x** (`/api/auth/[...all]`) dengan *custom password hasher* **Argon2id** (`@node-rs/argon2`: salt 16B, 19 MiB, t=2, p=1), akun terpadu (`USER`, `ADMIN`, `studentStatus`) tanpa *toggle role* |
| **Kriptografi ([`KEPUTUSAN.md`](./KEPUTUSAN.md) & [`lib/crypto/README.md`](./lib/crypto/README.md))** | **HKDF-SHA256** (4 subkunci terisolasi), **AES-256-GCM** (Proposal Proyek & Foto KTM + AAD), **HMAC-SHA256** (OTP `.ac.id` TTL 15 mnt & rantai audit log `DS2`), **Ed25519** (*Platform-Signed Attestation* portofolio + siklus hidup kunci `ACTIVE`/`DEACTIVATED`/`REVOKED` & `revokedSince`) |
| **Validasi & API** | **Zod 4** (`lib/validations/`, `.strict()`, nominal bulat IDR), REST API `/api/v1/**` sesuai `docs/api/openapi.yaml`, galat **RFC 9457** (`application/problem+json` tanpa *stack trace*) |
| **Keamanan Runtime** | `proxy.ts` (proteksi optimistik 9 rute privat), guard DAL server (`requireSession`, `requireRole`, `requireVerifiedStudent`), validasi *magic bytes* (`.pdf`/`.png`/`.jpg`), *rate limiter*, volume privat `DS3` |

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
7. `/api/v1/berkas/[id]` (`GET` — *authorized streaming* `DS3`)

---

## Struktur Folder Utama

- `app/` — App Router pages, Server Actions (`admin`, `chat`, `etalase-saya`), dan Route Handlers (`api/auth`, `api/v1`)
- `components/` — Komponen UI generik, layout (`Navbar`, `MobileNav`, `Footer`), dan *Client Islands* per domain
- `lib/` — `db.ts`, `auth/`, `dal/`, `ledger/`, `crypto/`, `api/problem.ts`, `validations/`
- `prisma/` — `schema.prisma`, `migrations/20261224155549_init_studance_v2/`, `seed.ts`, `jadikan-admin.ts`
- `security/` — Aset, DFD, threat model STRIDE, risk register, `access-test.md`, hardening, SBOM, dan `runtime/`
- `docs/` — `kebutuhan.md`, `arsitektur.md`, `keterlacakan.md`, `keamanan.md`, `api/openapi.yaml`, bukti & arsip praktikum
- `tests/` — Suite Vitest (`validations/`, `security/`, `crypto/`, `integration/`)

---

## Menjalankan & Memverifikasi Secara Lokal

> **Catatan Windows PowerShell + nvm:** Bila default global Node masih `20.x`, aktifkan Node `24.x` hanya untuk sesi terminal saat ini:
> ```powershell
> $env:PATH = "$env:NVM_HOME\v24.24.0;$env:PATH"
> node -v
> ```

```bash
# 1. Pasang dependensi
npm install

# 2. Siapkan environment variable dari template (jangan commit .env)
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
npx vitest run            # Hasil terakhir: 9 file test passed, 52/52 tests passed
npm run test:crypto       # Uji regresi kriptografi T1–T2 (lib/crypto/tests/)
npm run build             # Hasil terakhir: Next.js 16.5.1 Turbopack, 33/33 halaman
```

---

## Riwayat Tag Milestone

- `v0.1` / `crypto-v0.1` / `sec-0.1` — Tugas 1 (UI & Mock Data, Hashing Dasar, Threat Modeling STRIDE)
- `v0.2` / `crypto-v0.2` / `sec-0.2` — Tugas 2 (CRUD PostgreSQL, AES-256-GCM & HKDF Proposal Vault, Matriks RBAC/ABAC)
- **Target `v0.3` / `sec-0.3` (Arsitektur v2 Aktif)** — Penyatuan penuh ke `init_studance_v2`, Better Auth + Argon2id, Buku Besar Proteksi Dana, Ed25519 Attestation, REST API `/api/v1/**` RFC 9457, dan 41 uji otomatis Vitest.
