# Dokumen Keamanan, Matriks Akses & Bukti Kontrol — Studance v2

**Produk:** Studance — Dual-Mechanism Student Marketplace  
**Mata Kuliah:** Keamanan Komputasi dan Siber (`052353`) | Terintegrasi dengan PAW (`052355`) & Kriptografi (`052357`)  
**Standar Acuan:** OWASP Top 10:2025, NIST SP 800-30, NIST SP 800-57, RFC 9457 (`application/problem+json`)  
**Acuan Terkait:** `KEPUTUSAN.md` (`ADR-01`–`ADR-06`), `docs/arsitektur.md`, `docs/keterlacakan.md`, dan `security/access-test.md`

---

## 1. Model Peran & Matriks Kontrol Akses (v2)

Studance menggunakan arsitektur **Akun Terpadu (*Unified Account*)** tanpa *toggle role*. Hak akses dikendalikan melalui kombinasi peran (`role`: `USER` | `ADMIN`), status akademik (`studentStatus`: `UNVERIFIED` | `PENDING_VALIDATION` | `VERIFIED` | `REJECTED`), dan kepemilikan objek (*anti-IDOR*).

Lapisan penegakan:
1. **Optimistik (`proxy.ts`):** Mengecek keberadaan cookie sesi Better Auth pada 9 rute privat dan mengalihkan tamu ke `/masuk`.
2. **Server Guard (`lib/auth/guards.ts`):** `requireSession()`, `requireRole('ADMIN')`, dan `requireVerifiedStudent()` selalu membaca ulang atribut terbaru dari tabel `users` di PostgreSQL.
3. **Shared DAL (`lib/dal/*`):** Memeriksa kepemilikan objek (`clientId`, `providerId`, `studentId`, `ownerId`, keanggotaan utas `/chat`) serta filter domain kampus (`CAMPUS_ONLY`) sebelum mutasi/dekripsi.

| Sumber Daya / Operasi | Endpoint / Modul DAL | Tamu (Tanpa Sesi) | `USER` (`UNVERIFIED` / `PENDING_VALIDATION`) | `USER` (`VERIFIED`) | `ADMIN` |
| :--- | :--- | :-: | :-: | :-: | :-: |
| Katalog jasa & papan proyek publik | `GET /api/v1/jasa`, `GET /api/v1/proyek` | ALLOW | ALLOW | ALLOW | ALLOW |
| Kirim *Request Scope* / akses `/chat` | `POST /api/v1/jasa/[id]/request-scope`, `lib/dal/chat.ts` | DENY (`401`) | ALLOW (anggota utas) | ALLOW (anggota utas) | READ (mediasi) |
| CRUD etalase jasa & sakelar `Aktif`/`Sibuk` | `POST/PATCH/DELETE /api/v1/jasa`, `toggleAvailability` | DENY (`401`) | DENY (`403`) | ALLOW (milik sendiri) | MODERATE (`TAKEDOWN`) |
| Posting, edit, & batal proyek sendiri | `POST/PATCH/DELETE /api/v1/proyek` | DENY (`401`) | ALLOW (milik sendiri) | ALLOW (milik sendiri) | ALLOW (kelola) |
| Ajukan proposal (`PUBLIC` / `CAMPUS_ONLY`) | `POST /api/v1/proyek/[id]/proposal` | DENY (`401`) | DENY (`403`) | ALLOW (cocok domain kampus) | DENY (`403`) |
| Dekripsi isi proposal | `lib/dal/proposal.ts`, `getProjectById` | DENY | DENY (`403`) | ALLOW (pelamar / pemilik proyek) | ALLOW (audit) |
| Checkout, unggah deliverables, ACC, komplain | `/api/v1/pesanan/**`, `lib/dal/pesanan.ts` | DENY (`401`) | ALLOW (sebagai klien pesanan sendiri) | ALLOW (sesuai pihak pesanan) | MEDIATE |
| Ringkasan dompet & tarik saldo (`withdraw`) | `GET /api/v1/dompet`, `POST /api/v1/dompet/withdraw` | DENY (`401`) | ALLOW (dompet sendiri) | ALLOW (dompet sendiri) | ALLOW (dompet sendiri) |
| Verifikasi OTP `.ac.id` & unggah foto KTM | `/api/v1/verifikasi/otp`, `/api/v1/verifikasi/ktm` | DENY (`401`) | ALLOW (akun sendiri) | ALLOW (status tampil) | — |
| Verifikasi publik portofolio `Ed25519` | `POST /api/v1/portofolio/verifikasi` | ALLOW | ALLOW | ALLOW | ALLOW |
| Stream berkas privat `DS3` (KTM, chat, deliverables) | `GET /api/v1/berkas/[id]` | DENY (`401`) | ALLOW (pemilik / pihak terkait) | ALLOW (pemilik / pihak terkait) | ALLOW (KTM & mediasi) |
| Validasi KTM, putusan sengketa, takedown | `app/admin/*`, `lib/dal/admin.ts` | DENY (`401` / `/masuk`) | DENY (`403` / `/`) | DENY (`403` / `/`) | ALLOW |

---

## 2. Aturan Kepemilikan Objek (*Anti-IDOR*), Filter Kampus & Galat RFC 9457

- **Konsistensi Kode Status HTTP:**
  - **`401 Unauthorized`:** Permintaan tanpa sesi autentikasi valid (dilemparkan oleh `AuthGuardError(401, ...)`).
  - **`403 Forbidden`:** Pengguna terautentikasi tetapi tidak memenuhi peran (`ADMIN`), status akademik (`VERIFIED`), kepemilikan objek (`ownerId`/`clientId`/`providerId`/`studentId`), keanggotaan utas `/chat`, atau kecocokan domain pada proyek `CAMPUS_ONLY` (`CAMPUS_SCOPE_MISMATCH`).
  - **`404 Not Found`:** Entitas dengan `id` yang diminta tidak ada di basis data.
  - **`409 Conflict`:** Konflik status bisnis atau saldo tidak cukup (`INSUFFICIENT_BALANCE`, `INVALID_ORDER_STATUS`, `ALREADY_REVIEWED`).
  - **`413 Content Too Large`:** Ukuran berkas unggahan melebihi batas (`5 MiB`).
  - **`422 Unprocessable Content`:** Gagal validasi Zod 4 (`.strict()`), OTP salah/kedaluwarsa, atau *magic bytes* tidak cocok dengan ekstensi.
  - **`429 Too Many Requests`:** Batas laju permintaan terlampaui (`Retry-After` disertakan).
- **Format Galat Seragam (RFC 9457):** Seluruh error API `/api/v1/**` dipetakan melalui `mapErrorToProblem()` (`lib/dal/errors.ts`) dan `lib/api/problem.ts` dengan `Content-Type: application/problem+json; charset=utf-8` tanpa membocorkan *stack trace* (`delete body.stack` di produksi) maupun skema basis data.

---

## 3. Tabel Risiko & Bukti Kontrol Keamanan (OWASP Top 10:2025)

| Kategori OWASP 2025 | Ancaman Utama pada Studance | Kontrol Implementasi v2 | Bukti Uji Aktif & Arsip Historis |
| :--- | :--- | :--- | :--- |
| **A01: Broken Access Control** | Eskalasi peran ke `/admin`, IDOR berkas privat `DS3`, dekripsi proposal lintas pengguna, bypass filter `CAMPUS_ONLY`. | `proxy.ts` (9 rute privat), `lib/auth/guards.ts` (`requireSession`, `requireRole`, `requireVerifiedStudent`), cek kepemilikan & `CAMPUS_ONLY` di `lib/dal/*`. | `tests/integration/verifikasi-dan-akses.test.ts` (`RBAC-NEG-01/02`, `IDOR-NEG-01`), `tests/integration/marketplace-ledger.test.ts` (`PROY-NEG-01/02`), `tests/integration/pesanan-ed25519.test.ts` (`ORD-NEG-01`), `security/access-test.md`. Arsip v0.2: `docs/bukti/a01-sebelum.txt`, `a01-sesudah.txt`. |
| **A02: Security Misconfiguration** | Header keamanan hilang, eksposur versi server, port DB terbuka, atau kontainer berjalan sebagai `root`. | `next.config.ts` (`poweredByHeader: false`, CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), `Dockerfile` (`node:24-alpine`, `USER nextjs`), `compose.yaml` (`cap_drop: ALL`, `read_only: true`, port `127.0.0.1`). | `scripts/cek-header.mjs`, `security/hardening-notes.md`, `security/lynis-after.txt`, `security/image-scan-after.txt`. Arsip v0.2: `docs/bukti/a02-sebelum.txt`, `a02-sesudah.txt`. |
| **A03: Software Supply Chain Failures** | Dependensi rentan atau ketiadaan inventaris pustaka. | Lockfile `package-lock.json` terkunci, pemindaian image kontainer, dan inventaris SBOM CycloneDX. | `security/sbom.cdx.json`, `security/image-scan-before.txt`, `security/image-scan-after.txt`. Arsip v0.2: `docs/bukti/a03-sebelum.txt`, `a03-sesudah.txt`. |
| **A04: Cryptographic Failures** | Kebocoran proposal/KTM *at-rest*, *brute-force* OTP 6-digit, pemalsuan bukti portofolio, penggunaan ulang kunci lintas tujuan. | **`ADR-01`–`ADR-04`**: `Argon2id` (`@node-rs/argon2`), `HKDF-SHA256` (4 subkunci terisolasi), `AES-256-GCM` + nonce 96-bit + AAD (`buildProposalAad`, `buildKtmAad`), OTP `HMAC-SHA256` (`timingSafeEqual`, TTL 15 mnt), `Ed25519` + `revokedKeyIds`. | `tests/crypto/v2-primitives.test.ts`, `tests/integration/verifikasi-dan-akses.test.ts` (`OTP-*`, `KTM-POS-01`), `tests/integration/pesanan-ed25519.test.ts` (`ED25519-NEG-01..03`), `lib/crypto/tests/*`. |
| **A05: Injection** | SQL Injection, XSS pada konten pengguna, *path traversal*, dan *mass assignment*. | Prisma ORM 7 (kueri terparameterisasi), JSX *auto-escaping*, validasi Zod 4 `.strict()`, normalisasi Unicode NFC (`lib/crypto/input-validator.ts`), dan *path containment* UUID di `lib/dal/storage.ts`. | `tests/validations/schemas.test.ts`, `tests/security/runtime.test.ts`. Arsip v0.2: `docs/bukti/a05-sql-sebelum.txt`, `a05-sql-sesudah.txt`. |
| **A06: Insecure Design** | Manipulasi saldo negatif/ganda pada Proteksi Dana atau pencairan sebelum ACC. | `lib/ledger/index.ts` menggunakan `db.$transaction(...)`, menolak nominal `<= 0` atau melebihi saldo, catatan `WalletTransaction` *immutable*, serta transisi status pesanan ketat di `lib/dal/pesanan.ts`. | `tests/integration/marketplace-ledger.test.ts` (`PROY-POS-02`, `LEDGER-NEG-01/02`), `tests/integration/pesanan-ed25519.test.ts` (`ORD-POS-01`). |
| **A07: Authentication Failures** | *Brute-force* login, *credential stuffing*, atau *replay* OTP. | Better Auth 1.x + **Argon2id** (salt 16B, 19 MiB), *rate limiting* di Better Auth (`/sign-in/email` & `/sign-up/email`: 5/menit) serta `security/runtime/rate-limiter.ts` (`otp`: 3/menit, `publicApi`: 60/menit), OTP *single-use* (maks. 5 percobaan). | `tests/crypto/v2-primitives.test.ts`, `tests/security/runtime.test.ts`, `tests/integration/verifikasi-dan-akses.test.ts` (`OTP-NEG-01..03`). Arsip v0.2: `docs/bukti/a07-sebelum.txt`, `a07-sesudah.txt`. |
| **A08: Software or Data Integrity Failures** | Unggahan *polyglot*/berkas palsu dan modifikasi berkas deliverables pasca-ACC. | `security/runtime/file-validator.ts` (allowlist `.pdf`/`.png`/`.jpg` + validasi *magic bytes*), digest `SHA-256` deliverables, dan tanda tangan digital `Ed25519` terikat JSON kanonis. | `tests/security/runtime.test.ts`, `tests/integration/verifikasi-dan-akses.test.ts` (`KTM-NEG-01/02`), `tests/integration/pesanan-ed25519.test.ts` (`ED25519-NEG-01/02`). |
| **A09: Security Logging & Alerting Failures** | Penghapusan/pengubahan diam-diam log autentikasi, keputusan Admin, atau mutasi saldo. | `security/runtime/audit-logger.ts` (`ADR-05`): log JSONL berantai `prevHash` + `HMAC-SHA256` (subkunci `audit-log-chain`) ke `security/logs/audit.jsonl` (diabaikan Git), sanitasi field sensitif, dan fungsi `verifyAuditLogChain()`. | `tests/security/runtime.test.ts` (deteksi *tamper* baris log). Arsip v0.2: `docs/bukti/a09-sesudah.txt`. |
| **A10: Mishandling of Exceptional Conditions** | Kebocoran *stack trace*, pesan error SQL mentah, atau kegagalan dekripsi terbuka (*fail-open*). | `lib/api/problem.ts` & `lib/dal/errors.ts` (RFC 9457, hapus `stack` di produksi), serta prinsip *fail-closed* pada seluruh verifikasi kripto dan `file-validator.ts`. | `tests/integration/api-rfc9457.test.ts` (`API-NEG-01..04`). |

---

## 4. Keterbatasan & Risiko Residual yang Diakui

1. **In-Memory Rate Limiter:** `security/runtime/rate-limiter.ts` efektif untuk deployment *single-instance*; untuk multi-instance produksi perlu dipindahkan ke Redis atau *reverse proxy*.
2. **Trust Model `Ed25519` (`ADR-04`):** Tanda tangan bersifat *Platform-Signed Attestation* — membuktikan pengesahan platform Studance, bukan tanda tangan kunci privat individual milik klien/mahasiswa.
3. **Mode Non-Enkripsi Aplikasi `/chat` (`ADR-06`):** Pesan diskusi dilindungi TLS 1.3 (*in-transit*) dan RBAC keanggotaan utas tanpa enkripsi aplikasi *at-rest* agar mudah ditinjau oleh Admin Mediator saat sengketa.
4. **Pengembangan Lokal vs Produksi (`compose.yaml`):** Port `127.0.0.1:5433:5432` hanya untuk dev lokal; pada deployment produksi blok `ports:` pada layanan `db` wajib dihapus.
