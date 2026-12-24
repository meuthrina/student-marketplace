# Dokumen Arsitektur Sistem — Studance

**Mata Kuliah:** Pengembangan Aplikasi Web (`052355`) | Terintegrasi dengan Kriptografi (`052357`) & Keamanan Komputasi dan Siber (`052353`)  
**Program Studi:** Ilmu Komputer, Universitas Pertamina  
**Penyusun:** Iman Dwi Satrio (NIM: 105224029)  
**Acuan:** `docs/kebutuhan.md` (`K-01`–`K-12`), `KEPUTUSAN.md` (`ADR-01`–`ADR-06`), `security/dfd.md`, dan `security/risk-register.md`

---

## 1. Gambaran Umum Arsitektur

Studance dirancang sebagai aplikasi web monolitik modular berbasis **Next.js 16 (App Router)** dengan pola **Layered Architecture**, **Server-First Rendering**, dan **Shared Data Access Layer (DAL)**. Seluruh lapisan autentikasi, otorisasi RBAC 3 peran (_Unified Account_ tanpa _toggle role_), operasi kriptografi, serta transaksi buku besar **Proteksi Dana** ditegakkan di sisi server sebelum menyentuh basis data **PostgreSQL 18** maupun penyimpanan berkas privat (`DS3`).

```mermaid
flowchart TB
    subgraph Client["Browser (TB1 — Untrusted)"]
        UI["UI Pages & Client Islands<br/>(Filter Katalog, Form Zod, /chat, Sakelar Aktif/Sibuk)"]
    end

    subgraph App["Next.js 16 Server — Docker Non-Root (TB2)"]
        direction TB
        SC["Server Components<br/>(app/**/page.tsx, layout.tsx)"]
        SA["Server Actions<br/>(Mutasi Form UI, /chat, /admin)"]
        API["RESTful Route Handlers<br/>(/api/v1/** — OpenAPI 3.1 & RFC 9457)"]
        VAL["Validasi Masukan<br/>(lib/validations/ — Zod 4)"]
        DAL["Data Access Layer & RBAC<br/>(lib/dal/ — Otorisasi & Anti-IDOR)"]
        AUTH["Auth & Verifikasi<br/>(lib/auth/ — Better Auth + Argon2id)"]
        CRYPTO["Modul Kriptografi<br/>(lib/crypto/ — HKDF, AES-GCM, HMAC, Ed25519)"]
        LEDGER["Modul Proteksi Dana<br/>(lib/ledger/ — Transaksi Atomik)"]
        SEC["Kontrol Keamanan & Audit<br/>(security/runtime/ — Magic Bytes, Rate Limit, Audit Chain)"]
    end

    subgraph Storage["Isolated Storage Zone (TB3)"]
        DB[("DS1: PostgreSQL 18<br/>via Prisma 7")]
        LOG[("DS2: Audit Log JSON<br/>(Hash-Chained)")]
        FS[("DS3: Volume Privat<br/>(KTM Terenkripsi, Chat, Deliverables)")]
        KEYS[("DS4: Key & Secrets Store<br/>(Luar Repo, 0o600)")]
    end

    UI -->|"HTTPS / TLS 1.3"| SC
    UI -->|"Server Action"| SA
    UI -->|"HTTP JSON / Stream"| API

    SC --> DAL
    SA --> VAL --> DAL
    API --> VAL --> DAL

    DAL --> AUTH
    DAL --> CRYPTO
    DAL --> LEDGER
    DAL --> SEC

    AUTH --> DB
    DAL --> DB
    LEDGER --> DB
    CRYPTO --> KEYS
    SEC --> LOG
    DAL --> FS
```

---

## 2. Keputusan Rancangan Web Utama

| Aspek                          | Keputusan Terpilih                                                                                                                                                                                                                                                                                                            | Alasan Teknis & Keterkaitan 3 MK                                                                                                                                                                                                                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Struktur Kode & Penamaan**   | **Layered Architecture** — lapisan teknis berbahasa Inggris (`lib/db.ts`, `auth/`, `dal/`, `crypto/`, `ledger/`, `api/`, `validations/`), domain bisnis seragam Bahasa Indonesia (`jasa`, `proyek`, `proposal`, `pesanan`, `dompet`, `chat`, `verifikasi`, `portofolio`, `berkas`, `admin`), dan folder `security/` di _root_ | Menghilangkan ambiguitas dan duplikasi istilah antara rute UI, endpoint API, dan modul bisnis, sekaligus menjaga batas tanggung jawab lintas mata kuliah (PAW, Kriptografi, KKS) tetap jelas dan mudah diaudit.                                                                                                                     |
| **Pola Mutasi Data**           | **Hibrida (Server Actions + 7 Kelompok Endpoint REST `/api/v1/**`) berbasis Shared DAL\*\*                                                                                                                                                                                                                                    | Form internal UI, inbox `/chat`, sakelar `Aktif/Sibuk`, dan panel `/admin` memakai Server Actions untuk _progressive enhancement_ dan `revalidatePath`, sementara seluruh alur transaksi inti diekspos melalui `/api/v1/**` (OpenAPI 3.1 + galat RFC 9457). Keduanya memanggil fungsi bisnis dan otorisasi yang sama di `lib/dal/`. |
| **Penyimpanan Berkas (`DS3`)** | **Volume Privat di Luar `public/` + _Authorized Streaming Route_**                                                                                                                                                                                                                                                            | Foto KTM, lampiran `/chat`, dan _deliverables_ tidak pernah dapat diakses lewat URL statis. Akses baca wajib melalui `/api/v1/berkas/[id]` setelah verifikasi sesi dan kepemilikan/Admin; khusus foto KTM dienkripsi `AES-256-GCM` _at-rest_ dan didekripsi _on-the-fly_ (`ADR-03`).                                                |
| **Strategi _Rendering_**       | **Server-First dengan _Client Islands_**                                                                                                                                                                                                                                                                                      | Seluruh `layout.tsx`, `page.tsx`, kueri data awal Prisma, dan verifikasi sesi berjalan di Server Component. Direktif `"use client"` hanya dipasang pada komponen interaktif terkecil agar _bundle_ klien tetap ringan (Core Web Vitals).                                                                                            |

---

## 3. Rancangan Struktur Direktori Target

```text
studance/
├── app/                            # Next.js 16 App Router (tanpa folder pages/)
│   ├── layout.tsx                  # Root layout semantik (Server Component)
│   ├── page.tsx                    # Beranda utama & sorotan katalog (K-01)
│   ├── cari-jasa/                  # Eksplorasi katalog & detail jasa (K-01, K-02)
│   │   ├── page.tsx
│   │   └── [id]/page.tsx
│   ├── buka-jasa/page.tsx          # Edukasi/CTA verifikasi atau redirect ke etalase (K-03)
│   ├── etalase-saya/page.tsx       # Manajemen jasa & sakelar Aktif/Sibuk (K-03)
│   ├── cari-proyek/                # Papan proyek & pengajuan proposal (K-04, K-05)
│   │   ├── page.tsx
│   │   └── [id]/page.tsx
│   ├── posting-proyek/page.tsx     # Buat proyek Umum / Internal Kampus (K-04)
│   ├── proyek-saya/page.tsx        # Kelola proyek & seleksi proposal (K-04, K-05)
│   ├── chat/page.tsx               # Inbox diskusi 2-panel terpusat (K-06)
│   ├── pesanan/page.tsx            # Ruang kerja 2 tab: Klien & Penyedia Jasa (K-10)
│   ├── dompet/page.tsx             # Buku besar Proteksi Dana & withdraw (K-09)
│   ├── profil/page.tsx             # Profil & portofolio bertanda tangan Ed25519 (K-11)
│   ├── verifikasi-mahasiswa/       # Wizard OTP .ac.id & unggah KTM (K-08)
│   │   └── page.tsx
│   ├── admin/page.tsx              # Panel Validator, Mediator, Moderator (K-12)
│   ├── masuk/page.tsx              # Login akun terpadu (K-07)
│   ├── daftar/page.tsx             # Registrasi akun terpadu (K-07)
│   ├── cara-kerja/page.tsx         # Rute pendukung: alur kerja & Proteksi Dana
│   ├── tentang/page.tsx            # Rute pendukung: profil & visi Studance
│   ├── bantuan/page.tsx            # Rute pendukung: panduan & pengajuan komplain (K-12)
│   ├── notifikasi/page.tsx         # Rute pendukung: pusat pembaruan aktivitas akun
│   └── api/
│       ├── auth/[...all]/route.ts  # Handler Better Auth 1.x
│       └── v1/                     # RESTful API (OpenAPI 3.1, galat RFC 9457)
│           ├── jasa/               # GET/POST, [id] (GET/PATCH/DELETE), [id]/request-scope
│           ├── proyek/             # GET/POST, [id] (GET/PATCH/DELETE), [id]/proposal
│           ├── pesanan/            # POST, [id]/deliverables, [id]/acc, [id]/komplain
│           ├── dompet/             # GET, withdraw (POST)
│           ├── verifikasi/         # otp (POST), ktm (POST)
│           ├── portofolio/         # verifikasi (POST — Ed25519 + SHA-256)
│           └── berkas/[id]/        # GET — authorized file streaming (DS3)
├── components/                     # Komponen UI (Server & Client Islands)
│   ├── ui/                         # Primitif antarmuka generik
│   ├── layout/                     # Navbar, Footer, navigasi aktif & responsif
│   └── features/                   # Komponen per domain bisnis
│       ├── auth/
│       ├── jasa/
│       ├── proyek/
│       ├── pesanan/
│       ├── dompet/
│       ├── chat/
│       ├── verifikasi/
│       ├── portofolio/
│       └── admin/
├── hooks/                          # Custom React hooks untuk Client Islands
├── types/                          # Definisi tipe TypeScript lintas modul
├── styles/                         # Stylesheet global & token desain (globals.css)
├── lib/
│   ├── db.ts                       # Singleton Prisma 7 Client
│   ├── auth/                       # Konfigurasi Better Auth 1.x + custom Argon2id (ADR-01)
│   ├── dal/                        # Data Access Layer per domain (jasa, proyek, proposal, pesanan, dompet, chat, verifikasi, portofolio, berkas, admin)
│   ├── crypto/                     # HKDF, AES-256-GCM (Proposal & KTM), HMAC OTP, Ed25519 (ADR-02..04)
│   ├── ledger/                     # Mutasi atomik Proteksi Dana: checkout, ACC, refund, withdraw (K-09)
│   ├── api/                        # Helper respons API & pemetaan galat RFC 9457
│   └── validations/                # Skema Zod 4 per domain (jasa, proyek, proposal, pesanan, dompet, chat, verifikasi)
├── security/                       # Root keamanan: dokumentasi, konfigurasi, & utilitas runtime
│   ├── asset-inventory.md          # Inventaris aset & skala CIA 1–5
│   ├── dfd.md                      # DFD Level 0 & Trust Boundaries
│   ├── threat-model.md             # 14 ancaman STRIDE
│   ├── risk-register.md            # Risk Register NIST SP 800-30
│   ├── config/                     # Konfigurasi hardening (SSH, firewall, reverse proxy)
│   ├── logs/                       # Output log audit JSON hash-chained (diabaikan Git)
│   └── runtime/                    # Validasi magic bytes, rate limiter, audit logger berantai (ADR-05)
├── prisma/                         # schema.prisma, migrations/, seed.ts
├── docs/                           # kebutuhan.md, arsitektur.md, keterlacakan.md, api/openapi.yaml, praktikum
└── tests/                          # Unit, integrasi (Vitest), kriptografi, & E2E (Playwright)

```

---

## 4. Pembagian _Server Components_ vs _Client Components_

Sesuai prinsip **Server-First**, pemisahan lingkungan eksekusi komponen ditetapkan sebagai berikut:

| Komponen / Rute                                                                                      | Lingkungan | Alasan Teknis                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/layout.tsx`, `components/layout/Footer.tsx`                                                     | **Server** | Kerangka HTML5 semantik statis; tidak memerlukan _state_ browser.                                                                                     |
| `app/page.tsx`, `app/cara-kerja/page.tsx`, `app/tentang/page.tsx`                                    | **Server** | Konten informasi dan sorotan katalog awal dirender di server untuk performa LCP dan SEO.                                                              |
| `app/cari-jasa/page.tsx`, `app/cari-proyek/page.tsx`                                                 | **Server** | Membaca `searchParams` URL, mengambil data terfilter dari `lib/dal/` (PostgreSQL), dan mengirim HTML awal siap baca.                                  |
| `app/cari-proyek/[id]/page.tsx`, `app/pesanan/page.tsx`, `app/dompet/page.tsx`, `app/admin/page.tsx` | **Server** | Memverifikasi sesi & hak akses RBAC di server sebelum mengambil data sensitif (proposal terdekripsi untuk pemilik proyek, saldo dompet, antrean KTM). |
| `components/layout/NavActiveLink.tsx`                                                                | **Client** | Memerlukan `usePathname()` untuk menandai rute aktif pada navigasi.                                                                                   |
| `components/features/jasa/CatalogFilterBar.tsx`                                                      | **Client** | Mengelola _state_ pencarian, kategori, rentang harga IDR, dan menyinkronkannya ke _query string_ URL.                                                 |
| `components/features/jasa/AvailabilityToggle.tsx`                                                    | **Client** | Menangani interaksi sakelar `Aktif`/`Sibuk` sambil memicu Server Action pembaruan status.                                                             |
| `components/features/proyek/ProposalForm.tsx`                                                        | **Client** | Formulir terkendali pengajuan proposal (biaya IDR, durasi, strategi, lampiran) dengan tampilan galat per field dari server.                           |
| `components/features/chat/ChatWorkspace.tsx`                                                         | **Client** | Mengelola pemilihan utas pada tampilan 2-panel dan pengiriman pesan baru via Server Action (persisten DB, tanpa WebSocket).                           |
| `components/features/portofolio/PortfolioVerifyModal.tsx`                                            | **Client** | Menampilkan detail bukti tanda tangan **Ed25519** dan memicu verifikasi ke `POST /api/v1/portofolio/verifikasi`.                                      |

---

## 5. Kontrak Antarmuka Antarkomponen

Seluruh modul berkomunikasi melalui batas kontrak eksplisit berikut:

### 5.1 Kontrak Data Access Layer (`lib/dal/`)

- Setiap fungsi DAL privat wajib memanggil guard otorisasi (`requireSession`, `requireRole`, atau `requireVerifiedStudent`) sebelum menjalankan kueri Prisma (`lib/db.ts`).
- **Anti-IDOR:** Operasi baca/ubah/hapus pada `jasa`, `proyek`, `proposal`, `pesanan`, `dompet`, `chat`, dan `berkas` wajib memverifikasi kepemilikan objek (`ownerId === session.userId`, keanggotaan utas, atau peran `ADMIN` sesuai konteks).
- **Filter Internal Kampus (`K-04`, `K-05`):** Untuk proyek dengan visibilitas `CAMPUS_ONLY`, DAL menolak pelamar apabila domain kampus mahasiswa tidak cocok dengan target kampus proyek.

### 5.2 Kontrak Mutasi Hibrida (Server Actions & REST `/api/v1/**`)

- **Validasi Ganda:** Seluruh masukan dari browser divalidasi ulang di server menggunakan skema **Zod 4** (`lib/validations/`).
- **Standar Galat REST API (RFC 9457 — _Problem Details_):** Seluruh respons galat `/api/v1/**` (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`) memakai `Content-Type: application/problem+json` berstruktur `{ type, title, status, detail, instance, errors? }` tanpa mengekspos _stack trace_ atau skema PostgreSQL (`T-07`, `R-10`).
- **7 Kelompok Endpoint Inti OpenAPI 3.1 (`docs/api/openapi.yaml`):**

| Kelompok Domain                | Endpoint & Metode                                                                                                                               | Kebutuhan              | Fungsi Utama & Kontrol Server                                                                                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Katalog Jasa**            | `GET`, `POST /api/v1/jasa`<br>`GET`, `PATCH`, `DELETE /api/v1/jasa/[id]`<br>`POST /api/v1/jasa/[id]/request-scope`                              | `K-01`–`K-03`          | Eksplorasi katalog IDR, CRUD etalase khusus mahasiswa terverifikasi (anti-IDOR), serta pengiriman _Request Scope_ pra-checkout (wajib login, validasi $\ge 20$ karakter).                                                  |
| **2. Papan Proyek & Proposal** | `GET`, `POST /api/v1/proyek`<br>`GET`, `PATCH`, `DELETE /api/v1/proyek/[id]`<br>`POST /api/v1/proyek/[id]/proposal`                             | `K-04`, `K-05`         | Publikasi & kelola proyek (Umum / Internal Kampus) serta pengajuan proposal terenkripsi `AES-256-GCM` + AAD (penegakan filter kampus di server).                                                                           |
| **3. Pesanan & Ruang Kerja**   | `POST /api/v1/pesanan`<br>`PATCH /api/v1/pesanan/[id]/deliverables`<br>`PATCH /api/v1/pesanan/[id]/acc`<br>`POST /api/v1/pesanan/[id]/komplain` | `K-09`–`K-11`          | _Checkout_ Proteksi Dana, unggah _deliverables_ (validasi _magic bytes_ + hash `SHA-256`), persetujuan **ACC/Approve** (pencairan saldo atomik + tanda tangan `Ed25519`), serta eskalasi tiket komplain ke Admin Mediator. |
| **4. Dompet & Proteksi Dana**  | `GET /api/v1/dompet`<br>`POST /api/v1/dompet/withdraw`                                                                                          | `K-09`                 | Ringkasan Saldo Aktif, Dana Ditahan Sementara, Saldo Refund, riwayat mutasi, serta penarikan saldo (tolak nominal $\le 0$ atau melebihi saldo aktif).                                                                      |
| **5. Verifikasi Mahasiswa**    | `POST /api/v1/verifikasi/otp`<br>`POST /api/v1/verifikasi/ktm`                                                                                  | `K-08`                 | Pengiriman & validasi OTP `.ac.id` (`HMAC-SHA256`, TTL 15 menit) serta unggahan foto KTM terenkripsi `AES-256-GCM` (`MENUNGGU_VALIDASI`).                                                                                  |
| **6. Verifikasi Portofolio**   | `POST /api/v1/portofolio/verifikasi`                                                                                                            | `K-11`                 | Verifikasi publik keaslian bukti penyelesaian & hash _deliverables_ menggunakan kunci publik `Ed25519` dan pemeriksaan `revokedKeyIds`.                                                                                    |
| **7. Berkas Privat (`DS3`)**   | `GET /api/v1/berkas/[id]`                                                                                                                       | `K-06`, `K-08`, `K-10` | _Authorized streaming_ berkas di luar `public/` (lampiran `/chat`, _deliverables_, dan dekripsi _on-the-fly_ foto KTM khusus pemilik/Admin).                                                                               |

_(Catatan: Pengiriman pesan di inbox `/chat`, sakelar ketersediaan `Aktif`/`Sibuk`, dan aksi operasional panel `/admin` ditangani melalui Server Actions yang memanggil lapisan `lib/dal/` yang sama)._

### 5.3 Kontrak Modul Kriptografi (`lib/crypto/`)

Mengacu pada `KEPUTUSAN.md` (`ADR-01`–`ADR-05`):

- `deriveSubkey(purpose)` — Menurunkan subkunci 32 byte via HKDF-SHA256 (`proposal-encryption`, `ktm-encryption`, `otp-verification`, `audit-log-chain`).
- `sealData(plaintext, purpose, aad)` / `openData(packet, purpose, aad)` — Enkripsi & dekripsi `AES-256-GCM` (_fail-closed_ bila tag/AAD/kunci tidak cocok).
- `generateOtp()` / `verifyOtp(code, context, storedMac)` — OTP 6-digit CSPRNG + `HMAC-SHA256` (`timingSafeEqual`, TTL 15 menit).
- `signCompletionProof(canonicalPayload)` / `verifyCompletionProof(proof, signature)` — Penandatanganan & verifikasi `Ed25519` dengan pemeriksaan `revokedKeyIds` secara _fail-closed_.

### 5.4 Kontrak Buku Besar Proteksi Dana (`lib/ledger/`)

- Seluruh perpindahan saldo (_checkout_ jasa / deposit proyek → **Dana Ditahan Sementara** → **Saldo Aktif** saat ACC atau **Saldo Refund** saat batal/mediasi → **Withdraw**) dieksekusi di dalam satu **Prisma Interactive Transaction (`prisma.$transaction`)**.
- Setiap mutasi wajib menghasilkan catatan _immutable_ di riwayat mutasi dompet dan menolak operasi yang menghasilkan saldo $< 0$ (`R-03`).

### 5.5 Kontrak Keamanan Runtime (`security/runtime/`)

- **Validasi Berkas:** Memeriksa _allowlist_ ekstensi (`.pdf`, `.png`, `.jpg`) sekaligus **magic bytes** biner sebelum menulis ke `DS3` (`R-13`).
- **Audit Logger Berantai (`ADR-05`):** Mencatat kejadian keamanan (autentikasi, verifikasi OTP/KTM, keputusan Admin, mutasi ledger, verifikasi kripto) dalam format JSON terstruktur berantai (`prevHash` + `HMAC-SHA256`) ke `security/logs/` tanpa pernah mencatat _plaintext_ kata sandi atau _secrets_.

---

## 6. Arsitektur Deployment & Isolasi Kontainer

- **Kontainerisasi (`compose.yaml`):** Layanan `app` (Next.js 16 berjalan sebagai pengguna _non-root_ dengan `cap_drop: ALL`, `no-new-privileges: true`, filesystem `read_only`) dan `db` (**PostgreSQL 18** tanpa pemetaan port ke host, hanya dapat diakses melalui jaringan internal Compose).
- **Volume Terisolasi:** Volume terpisah untuk data PostgreSQL (`DS1`), direktori berkas privat (`DS3`), dan log audit (`DS2`); kunci kriptografi (`DS4`) dipasang _read-only_ dari luar repositori.
- **Reverse Proxy & TLS 1.3:** Penghentian TLS 1.3, header keamanan (HSTS, CSP, `X-Content-Type-Options`), dan _rate limiting_ ditempatkan di depan layanan `app`.
