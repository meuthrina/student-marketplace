# Skenario Uji Validasi Server (Zod 4) & Keamanan Sesi (Better Auth) — Studance v2

**Produk:** Studance — Dual-Mechanism Student Marketplace  
**Mata Kuliah:** Pengembangan Aplikasi Web (`052355`) | Terintegrasi dengan Kriptografi (`052357`) & Keamanan Komputasi dan Siber (`052353`)  
**Acuan:** `docs/arsitektur.md`, `docs/api/openapi.yaml`, `KEPUTUSAN.md` (`ADR-01`–`ADR-03`), `lib/validations/*`, `lib/auth/*`, dan `tests/`

---

## 1. Diagram Alur Validasi, Autentikasi & Penanganan Galat (v2)

```mermaid
flowchart LR
    Client["Client Island<br/>(Validasi Awal UX & Aksesibilitas)"] --> Route["Route Handler /api/v1/**<br/>atau Server Action"]
    Route --> Auth["Better Auth 1.x + Guards<br/>(lib/auth/index.ts, Argon2id,<br/>Cookie HttpOnly/Secure/SameSite=Lax)"]
    Auth -->|"401 / 403"| Problem["RFC 9457 Problem Details<br/>(application/problem+json)"]
    Auth --> Val["Validasi Server Zod 4<br/>(lib/validations/*.ts, .strict())"]
    Val -->|"422 + errors"| Problem
    Val --> Dal["Shared DAL & Ledger Atomik<br/>(lib/dal/*, lib/ledger/index.ts,<br/>Anti-IDOR, AES-256-GCM, Ed25519)"]
    Dal -->|"403 / 404 / 409 / 413"| Problem
    Dal --> Db[("PostgreSQL 18 / DS3 Privat")]
    Dal --> Ok["Respons 200 / 201 / 204"]
```

---

## 2. Matriks Skenario Uji Validasi (`lib/validations/*` & `tests/`)

Seluruh skema Zod 4 memakai `.strict()` (menolak properti asing) dan memvalidasi nominal uang sebagai bilangan bulat aman **IDR** (`int().safe()`).

| ID Skenario | Modul Skema / Endpoint | Masukan Uji | Aturan yang Diuji | Hasil Aktual (`vitest`) | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **VAL-01** | `createServiceSchema` (`lib/validations/jasa.ts`) | Jasa valid + 1 paket `BASIC` (`priceIdr: 250000`) | Struktur lengkap, harga bulat IDR, durasi valid | `success: true` (`tests/validations/schemas.test.ts`) | **PASS** |
| **VAL-02** | `createServiceSchema` (`lib/validations/jasa.ts`) | Menyisipkan field asing `hackerField: true` | `.strict()` menolak *mass assignment* | `success: false` | **PASS** |
| **VAL-03** | `requestScopeSchema` (`lib/dal/jasa.ts`) | `requestScopeText: "Terlalu pendek"` (< 20 karakter) | Batas minimum deskripsi kebutuhan pra-checkout | Ditolak validasi Zod (`tests/integration/marketplace-ledger.test.ts`) | **PASS** |
| **VAL-04** | `createProjectSchema` (`lib/validations/proyek.ts`) | `visibility: 'CAMPUS_ONLY'` tanpa `targetCampusDomain` | `.superRefine()` mewajibkan domain `*.ac.id` | `success: false` | **PASS** |
| **VAL-05** | `createProjectSchema` (`lib/validations/proyek.ts`) | `visibility: 'CAMPUS_ONLY'` dengan `targetCampusDomain: 'universitaspertamina.ac.id'` | Format domain kampus sah & tenggat di masa depan | `success: true` | **PASS** |
| **VAL-06** | `submitProposalSchema` (`lib/validations/proposal.ts`) | `bidAmountIdr: -100` | Tolak nominal negatif IDR | `success: false` | **PASS** |
| **VAL-07** | `createOrderSchema` (`lib/validations/pesanan.ts`) | `orderType: 'SERVICE'` tetapi membawa `projectId`/`proposalId` | *Discriminated union* wajib cocok sesuai `orderType` | `success: false` | **PASS** |
| **VAL-08** | `withdrawSchema` (`lib/validations/dompet.ts`) | `amountIdr: 5000` (< 10.000 IDR) | Batas minimum penarikan IDR | `success: false` | **PASS** |
| **VAL-09** | `otpRequestSchema` (`lib/validations/verifikasi.ts`) | `campusEmail: 'mhs@gmail.com'` | Regex wajib domain resmi `*.ac.id` | `success: false` | **PASS** |
| **VAL-10** | `otpVerifySchema` (`lib/validations/verifikasi.ts`) | `campusEmail: '...ac.id'`, `otpCode: '123456'` | Format kode OTP tepat 6 digit angka | `success: true` | **PASS** |
| **VAL-11** | `verifyProofSchema` (`lib/validations/portofolio.ts`) | `proofId: ''`, `deliverableSha256: 'bukan-hash-hex'` | `proofId` non-kosong & hash tepat 64 hex | `422` RFC 9457 (`tests/integration/api-rfc9457.test.ts`) | **PASS** |
| **VAL-12** | `reviewKtmSchema` (`lib/validations/admin.ts`) | `decision: 'REJECTED'` tanpa `rejectionReason` | `.superRefine()` mewajibkan alasan penolakan ≥ 5 kar. | `success: false` | **PASS** |
| **VAL-13** | `file-validator.ts` (`security/runtime/`) | PNG *magic bytes* berekstensi `.pdf` atau `.exe` | Allowlist ekstensi + verifikasi *magic bytes* biner | `valid: false` / `422` (`tests/security/runtime.test.ts`) | **PASS** |

---

## 3. Aksesibilitas Formulir & Umpan Balik Galat

Seluruh formulir *Client Island* (`LoginForm`, `RegisterForm`, `VerifyStudentWizard`, `CreateProjectForm`, `ProposalBidForm`, `EtalaseSayaClient`, `DompetClient`) menerapkan:
- Asosiasi eksplisit `<label htmlFor="...">` ke setiap `<input>`, `<select>`, dan `<textarea>`.
- Atribut `aria-invalid={Boolean(fieldError)}` dan `aria-describedby` yang menunjuk ID pesan kesalahan atau petunjuk format.
- Kontainer galat global ber-role `role="alert"` (`aria-live="polite"`) sehingga perubahan pesan error langsung dibacakan oleh pembaca layar.
- Pemetaan galat terstruktur `errors` dari respons **RFC 9457 (`application/problem+json`)** langsung ke field yang bermasalah.
- Navigasi papan ketik penuh dengan indikator fokus terlihat (`focus-visible:outline`).

---

## 4. Evaluasi Kriptografi & Keamanan Sesi (`ADR-01`–`ADR-03`)

1. **Autentikasi & Sesi Terpadu (`ADR-01` — `lib/auth/index.ts`, `lib/auth/password.ts`):**
   - Menggunakan pustaka tunggal **Better Auth 1.x** dengan Prisma adapter (`lib/db.ts`) dan cookie sesi `HttpOnly`, `Secure` (di produksi), `SameSite=Lax`.
   - Kata sandi di-hash menggunakan *custom password hasher* **Argon2id** (`@node-rs/argon2`: salt acak 16 byte CSPRNG, memori `19 MiB` / `19456 KiB`, iterasi `2`, paralelisme `1`, keluaran `32` byte). Terbukti menghasilkan hash berbeda untuk kata sandi identik pada `tests/crypto/v2-primitives.test.ts`.
   - Atribut `role`, `studentStatus`, `campusDomain`, `campusName`, dan `isAvailable` dikunci dengan `input: false` pada `additionalFields` untuk mencegah eskalasi hak akses saat registrasi.
   - Proteksi *rate limit* aktif pada `/sign-in/email` dan `/sign-up/email` (maks. `5` permintaan/menit).

2. **Verifikasi Mahasiswa `.ac.id` via OTP `HMAC-SHA256` (`ADR-02` — `lib/crypto/otp.ts`, `lib/dal/verifikasi.ts`):**
   - Kode 6-digit dibangkitkan via CSPRNG dengan *rejection sampling* (bebas bias modulo).
   - Disimpan sebagai digest `HMAC-SHA256` menggunakan subkunci HKDF `otp-verification`, terikat pada konteks `userId|email|expiresAt` dengan masa berlaku **15 menit** dan batas **5 percobaan**.
   - Verifikasi berjalan konstan waktu (`crypto.timingSafeEqual`) dan bersifat *single-use* (`otpConsumedAt`). Diuji positif & negatif pada `tests/integration/verifikasi-dan-akses.test.ts`.

3. **Enkripsi Terautentikasi `AES-256-GCM` (`ADR-03` — `lib/crypto/symmetric.ts`, `lib/crypto/input-validator.ts`):**
   - Proposal proyek (subkunci `proposal-encryption`) dan berkas foto KTM di volume privat `DS3` (subkunci `ktm-encryption`) dienkripsi dengan `AES-256-GCM` (kunci 32B HKDF, nonce 96-bit unik CSPRNG, tag 128-bit).
   - Pengikatan konteks via AAD (`proposal|proyek:{projectId}|student:{studentId}` dan `ktm|user:{userId}|req:{verificationId}`) mencegah *context-swapping* secara *fail-closed*.
   - Masukan kriptografi dinormalisasi Unicode NFC dan dicek ketat (tolak `NaN`, `Infinity`, angka negatif, dan properti asing).
