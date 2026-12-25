# Dokumen Keamanan, Matriks Akses & Bukti Kontrol — Studance v0.3

**Produk:** Studance — Dual-Mechanism Student Marketplace  
**Mata Kuliah:** Keamanan Komputasi dan Siber (`052353`) | Terintegrasi dengan PAW (`052355`) & Kriptografi (`052357`)  
**Standar Acuan:** OWASP Top 10:2025, NIST SP 800-30, NIST SP 800-57, RFC 9457 (`application/problem+json`)  
**Acuan Terkait:** `KEPUTUSAN.md` (`ADR-01`–`ADR-07`), `docs/arsitektur.md`, `docs/keterlacakan.md`, `security/access-test.md`, dan `docs/bukti/audit-v0.3.txt`

---

## 1. Model Peran & Matriks Kontrol Akses (v0.3)

Studance menggunakan arsitektur **Akun Terpadu (_Unified Account_)** tanpa _toggle role_. Hak akses dikendalikan melalui kombinasi peran (`role`: `USER` | `ADMIN`), status akademik (`studentStatus`: `UNVERIFIED` | `PENDING_VALIDATION` | `VERIFIED` | `REJECTED`), kepemilikan objek (_anti-IDOR_), dan validasi _Same-Origin_ CSRF (`lib/api/origin.ts`).

Lapisan penegakan:

1. **Optimistik (`proxy.ts`):** Mengecek keberadaan cookie sesi Better Auth pada 9 rute privat dan mengalihkan tamu ke `/masuk`.
2. **Proteksi CSRF Mutasi (`lib/api/origin.ts`):** Seluruh `14` Route Handler mutasi (`POST`/`PATCH`/`DELETE`) di `app/api/v1/**` menolak `Sec-Fetch-Site: cross-site` dan ketidaksesuaian `Origin` vs `X-Forwarded-Host`/`Host` dengan `403` RFC 9457 (kecuali membawa `Authorization: Bearer ...` atau klien non-browser tanpa `Origin`).
3. **Server Guard (`lib/auth/guards.ts`):** `requireSession()`, `requireRole('ADMIN')`, dan `requireVerifiedStudent()` selalu membaca ulang atribut terbaru dari tabel `users` di PostgreSQL.
4. **Shared DAL (`lib/dal/*`):** Memeriksa kepemilikan objek (`clientId`, `providerId`, `studentId`, `ownerId`, keanggotaan utas `/chat`) serta filter domain kampus (`CAMPUS_ONLY`) sebelum mutasi/dekripsi.

| Sumber Daya / Operasi                                        | Endpoint / Modul DAL                                      |    Tamu (Tanpa Sesi)     | `USER` (`UNVERIFIED` / `PENDING_VALIDATION`) |       `USER` (`VERIFIED`)        |        `ADMIN`         |
| :----------------------------------------------------------- | :-------------------------------------------------------- | :----------------------: | :------------------------------------------: | :------------------------------: | :--------------------: |
| Katalog jasa & papan proyek publik                           | `GET /api/v1/jasa`, `GET /api/v1/proyek`                  |          ALLOW           |                    ALLOW                     |              ALLOW               |         ALLOW          |
| Kirim _Request Scope_ / akses `/chat`                        | `POST /api/v1/jasa/[id]/request-scope`, `lib/dal/chat.ts` |       DENY (`401`)       |             ALLOW (anggota utas)             |       ALLOW (anggota utas)       |     READ (mediasi)     |
| CRUD etalase jasa & sakelar `Aktif`/`Sibuk`                  | `POST/PATCH/DELETE /api/v1/jasa`, `toggleAvailability`    |       DENY (`401`)       |                 DENY (`403`)                 |      ALLOW (milik sendiri)       | MODERATE (`TAKEDOWN`)  |
| Posting, edit, & batal proyek sendiri                        | `POST/PATCH/DELETE /api/v1/proyek`                        |       DENY (`401`)       |            ALLOW (milik sendiri)             |      ALLOW (milik sendiri)       |     ALLOW (kelola)     |
| Ajukan proposal (`PUBLIC` / `CAMPUS_ONLY`)                   | `POST /api/v1/proyek/[id]/proposal`                       |       DENY (`401`)       |                 DENY (`403`)                 |   ALLOW (cocok domain kampus)    |      DENY (`403`)      |
| Dekripsi isi proposal                                        | `lib/dal/proposal.ts`, `getProjectById`                   |           DENY           |                 DENY (`403`)                 | ALLOW (pelamar / pemilik proyek) |     ALLOW (audit)      |
| Checkout, unggah deliverables, ACC, komplain                 | `/api/v1/pesanan/**`, `lib/dal/pesanan.ts`                |       DENY (`401`)       |    ALLOW (sebagai klien pesanan sendiri)     |   ALLOW (sesuai pihak pesanan)   |        MEDIATE         |
| Ringkasan dompet & tarik saldo (`withdraw`)                  | `GET /api/v1/dompet`, `POST /api/v1/dompet/withdraw`      |       DENY (`401`)       |            ALLOW (dompet sendiri)            |      ALLOW (dompet sendiri)      | ALLOW (dompet sendiri) |
| Verifikasi OTP `.ac.id` & unggah foto KTM                    | `/api/v1/verifikasi/otp`, `/api/v1/verifikasi/ktm`        |       DENY (`401`)       |             ALLOW (akun sendiri)             |      ALLOW (status tampil)       |           —            |
| Registri kunci publik `Ed25519`                              | `GET /api/v1/portofolio/keys`                             | ALLOW (`200`, cache 60s) |                    ALLOW                     |              ALLOW               |         ALLOW          |
| Verifikasi publik portofolio `Ed25519`                       | `POST /api/v1/portofolio/verifikasi`                      |          ALLOW           |                    ALLOW                     |              ALLOW               |         ALLOW          |
| Stream berkas privat `DS3` (KTM, chat, deliverables)         | `GET /api/v1/berkas/[id]`                                 |       DENY (`401`)       |       ALLOW (pemilik / pihak terkait)        | ALLOW (pemilik / pihak terkait)  | ALLOW (KTM & mediasi)  |
| Validasi KTM, putusan sengketa, takedown, rotasi/cabut kunci | `app/admin/*`, `lib/dal/admin.ts`                         | DENY (`401` / `/masuk`)  |              DENY (`403` / `/`)              |        DENY (`403` / `/`)        |         ALLOW          |

---

## 2. Aturan Kepemilikan Objek (_Anti-IDOR_), CSRF & Galat RFC 9457

- **`400 Bad Request`:** JSON payload rusak / tidak dapat diparse (`bacaJson`).
- **`401 Unauthorized`:** Permintaan tanpa sesi autentikasi valid (`AuthGuardError(401, ...)`).
- **`403 Forbidden`:** Gagal RBAC (`ADMIN`), status akademik (`VERIFIED`), kepemilikan objek (_anti-IDOR_), filter `CAMPUS_ONLY`, atau penolakan CSRF (`Origin` asing / `Sec-Fetch-Site: cross-site`).
- **`404 Not Found`:** Entitas dengan `id` yang diminta tidak ditemukan.
- **`409 Conflict`:** Konflik status bisnis atau saldo tidak cukup (`INSUFFICIENT_BALANCE`, `INVALID_ORDER_STATUS`).
- **`413 Content Too Large`:** Ukuran berkas unggahan melebihi `5 MiB`.
- **`422 Unprocessable Content`:** Gagal validasi Zod 4 (`.strict()`), OTP salah/kedaluwarsa, atau _magic bytes_ tidak cocok.
- **`429 Too Many Requests`:** Batas laju permintaan terlampaui (`Retry-After` disertakan).
- **Format Galat Seragam (RFC 9457):** Seluruh error API `/api/v1/**` memakai `application/problem+json; charset=utf-8` (`lib/api/problem.ts` & `lib/dal/errors.ts`) tanpa _stack trace_ di produksi. Di sisi klien, `lib/api/client-error.ts` (`parseProblemMessage`) memetakan status HTTP ke pesan Bahasa Indonesia yang ramah dan menyembunyikan detail teknis pada status `500+`.

---

## 3. Pemetaan Risiko & Bukti Kontrol (OWASP Top 10:2025)

| Kategori OWASP 2025                            | Ancaman Utama pada Studance                                                                                      | Kontrol Implementasi v0.3                                                                                                                                                                                                                                                | Bukti Uji Aktif & Artefak                                                                                                                                                                        |
| :--------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A01: Broken Access Control**                 | Eskalasi peran ke `/admin`, IDOR berkas/jasa/proyek, CSRF lintas situs, bypass filter `CAMPUS_ONLY`.             | `proxy.ts` (9 rute), `lib/api/origin.ts` (`validateSameOrigin` di 14 handler mutasi), `lib/auth/guards.ts`, cek kepemilikan & `CAMPUS_ONLY` di `lib/dal/*`.                                                                                                              | `tests/security/env-and-origin.test.ts`, `tests/integration/api-endpoints.test.ts`, `tests/integration/verifikasi-dan-akses.test.ts`, `e2e/akses.spec.ts`, `e2e/keamanan.spec.ts`.               |
| **A02: Security Misconfiguration**             | Header keamanan hilang, env kritis tidak valid, port DB terbuka, atau kontainer berjalan sebagai `root`.         | `next.config.ts` (`poweredByHeader: false`, CSP `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), `lib/env.ts` (validasi Zod 4 fail-fast), `Dockerfile` (`node:24-alpine`, non-root), `compose.yaml` (`127.0.0.1`). | `e2e/keamanan.spec.ts`, `tests/security/env-and-origin.test.ts`, `security/hardening-notes.md`, `security/lynis-after.txt`.                                                                      |
| **A03: Software Supply Chain Failures**        | Dependensi rentan atau ketiadaan pemantauan pembaruan paket & verifikasi tanda tangan registri.                  | `.github/dependabot.yml` (mingguan untuk `npm`, `docker`, `github-actions` + grouping minor/patch), `package-lock.json`, SBOM CycloneDX, dan audit tanda tangan npm.                                                                                                     | `docs/bukti/audit-v0.3.txt` (`614` paket bertanda tangan terverifikasi, `204` attestations), `security/sbom.cdx.json`.                                                                           |
| **A04: Cryptographic Failures**                | Kebocoran proposal/KTM _at-rest_, _brute-force_ OTP 6-digit, pemalsuan bukti portofolio, penggunaan ulang kunci. | **`ADR-01`–`ADR-04`, `ADR-07`**: `Argon2id`, `HKDF-SHA256` (4 subkunci), `AES-256-GCM` + nonce 96-bit + AAD, OTP `HMAC-SHA256`, `Ed25519` + siklus hidup kunci (`ACTIVE`/`DEACTIVATED`/`REVOKED`, `revokedSince`, `fingerprintSha256`).                                  | `tests/crypto/v2-primitives.test.ts`, `tests/crypto/key-lifecycle.test.ts`, `tests/integration/key-lifecycle-admin.test.ts`, `tests/integration/pesanan-ed25519.test.ts`, `npm run test:crypto`. |
| **A05: Injection**                             | SQL Injection, Stored XSS pada judul/deskripsi jasa, _path traversal_, dan _mass assignment_.                    | Prisma ORM 7 (kueri terparameterisasi), JSX _auto-escaping_, Zod 4 `.strict()`, normalisasi NFC, _path containment_ UUID (`lib/dal/storage.ts`).                                                                                                                         | `tests/validations/schemas.test.ts`, `tests/security/runtime.test.ts`, `e2e/keamanan.spec.ts` (Stored XSS `<img src=x onerror=...>` tidak dieksekusi).                                           |
| **A07: Authentication Failures**               | _Brute-force_ login, _credential stuffing_, atau _replay_ OTP.                                                   | Better Auth 1.x + **Argon2id**, _rate limiting_ Better Auth & `security/runtime/rate-limiter.ts`, OTP _single-use_ (maks. 5 percobaan), tidak mengekspos `devOtpCode` di `NODE_ENV === "production"`.                                                                    | `tests/integration/verifikasi-dan-akses.test.ts`, `tests/components/login-form.test.tsx`, `e2e/auth.setup.ts`.                                                                                   |
| **A09: Security Logging & Alerting Failures**  | Manipulasi log autentikasi, keputusan Admin, atau rotasi/cabut kunci.                                            | `security/runtime/audit-logger.ts` (`ADR-05`): log JSONL berantai `prevHash` + `HMAC-SHA256`, sanitasi field sensitif (API key/OTP/email disamarkan via `maskEmail`).                                                                                                    | `tests/security/runtime.test.ts`, `tests/eksternal/email.test.ts` (peringatan fallback tanpa bocorkan OTP/API key).                                                                              |
| **A10: Mishandling of Exceptional Conditions** | Kegagalan layanan email merusak transaksi utama, kebocoran _stack trace_, atau _fail-open_.                      | `lib/eksternal/email.ts` (timeout `4000ms`, validasi respons Zod 4, fallback halus `{ sent: false, fallback: true }`), `lib/api/problem.ts` (RFC 9457), `lib/api/client-error.ts`, _error boundary_ `error.tsx` pada 5 rute inti tanpa `error.stack`.                    | `tests/eksternal/email.test.ts`, `tests/components/client-error.test.ts`, `tests/integration/api-endpoints.test.ts`, `tests/integration/api-rfc9457.test.ts`.                                    |

---

## 4. Analisis Celah & Perbaikan (Temuan Nyata)

1. **Temuan 1 — Ketiadaan Validasi CSRF `Origin`/`Sec-Fetch-Site` pada Route Handler Mutasi (A01):**
   - _Masalah:_ Endpoint mutasi JSON/multipart di `app/api/v1/**` sebelumnya hanya mengandalkan `SameSite=Lax` cookie tanpa verifikasi eksplisit header `Origin` / `Sec-Fetch-Site`.
   - _Perbaikan:_ Menambahkan `validateSameOrigin(req)` (`lib/api/origin.ts`) di awal seluruh `14` handler mutasi `app/api/v1/**` (dengan bypass `Authorization: Bearer ...` untuk klien non-cookie).
   - _Status:_ **Diperbaiki & terverifikasi** (`tests/security/env-and-origin.test.ts`, `tests/integration/api-endpoints.test.ts`, `e2e/keamanan.spec.ts`).
2. **Temuan 2 — `devOtpCode` & Ketiadaan Adapter Email Berbatas Waktu (A07/A10):**
   - _Masalah:_ Alur OTP `.ac.id` sebelumnya hanya mencatat simulasi konsol tanpa adapter email eksternal ber-timeout dan tanpa metadata fallback eksplisit pada antarmuka pengguna.
   - _Perbaikan:_ Membuat `lib/eksternal/email.ts` (timeout 4s, Zod 4, fallback halus), mengintegrasikannya ke `lib/dal/verifikasi.ts` (menjamin OTP mentah **tidak pernah** dikirim di `NODE_ENV === "production"`) dan _best-effort_ pada `lib/dal/pesanan.ts`, serta menampilkan banner degradasi parsial ke jalur **Verifikasi KTM** pada `VerifyStudentWizard.tsx`.
   - _Status:_ **Diperbaiki & terverifikasi** (`tests/eksternal/email.test.ts`, `tests/integration/verifikasi-dan-akses.test.ts`).
3. **Temuan 3 — Audit Dependensi Transitif `prisma` (`docs/bukti/audit-v0.3.txt`, A03):**
   - _Temuan jujur:_ `npm audit --omit=dev --audit-level=high` melaporkan **`4 high severity vulnerabilities`** transitif di dalam paket CLI `prisma@7.10.1` (`effect <=3.22.0` via `@prisma/config` — ReDoS `Schema.TemplateLiteral`, dan `mysql2 <=3.24.6` — SQLi mode `NO_BACKSLASH_ESCAPES`). Perbaikan otomatis menyarankan _breaking major upgrade_ ke `prisma@8.0.1` sehingga `npm audit fix --force` **tidak** dijalankan.
   - _Triase & Mitigasi:_ Studance menggunakan **PostgreSQL** (bukan `mysql2`) dan tidak memakai `effect` `Schema.TemplateLiteral` di runtime aplikasi. `npm audit signatures` lulus bersih (`614` paket terverifikasi, `exit code 0`). Upgrade ke Prisma 8 dijadwalkan pada evaluasi pasca-v0.3 setelah matriks kompatibilitas siap.

---

## 5. Hasil Pengujian Terbaru (Node `v24.24.0`)

| Suite / Perintah                                              | Hasil Nyata                                                                                |
| :------------------------------------------------------------ | :----------------------------------------------------------------------------------------- |
| `npx tsc --noEmit`                                            | Lulus (`0` error)                                                                          |
| `npm run test:run` (Vitest)                                   | Lulus (`14/14` file uji, **`85/85` tes**)                                                  |
| `npx playwright test` (E2E pada `studance_test` reset + seed) | Lulus (**`12/12` tes** — `3` setup + `9` chromium)                                         |
| `npm run test:crypto` (regresi kriptografi T1–T2)             | Lulus (`exit code 0` — tercatat pada verifikasi K-3/K-4)                                   |
| `npm audit --omit=dev --audit-level=high`                     | Exit code `1` (`4 high` transitif `prisma`; terdokumentasi di `docs/bukti/audit-v0.3.txt`) |
| `npm audit signatures`                                        | Exit code `0` (`614` paket terverifikasi, `204` attestations)                              |

---

## 6. Keterbatasan & Risiko Residual yang Diakui

1. **In-Memory Rate Limiter:** `security/runtime/rate-limiter.ts` efektif untuk _single-instance_; deployment multi-instance produksi membutuhkan Redis atau _reverse proxy_ terdistribusi.
2. **Layanan Email Sandbox Gratis:** Mode sandbox/free tier (Mailtrap/Brevo/Resend) memiliki batasan kuota harian dan domain penerima terverifikasi; fallback ke jalur **Verifikasi KTM** selalu tersedia agar alur utama tidak berhenti.
3. **Peringatan `next start` pada `output: standalone`:** Saat `playwright.config.ts` menjalankan `npx next start -H 127.0.0.1 -p 3000`, Next.js menampilkan peringatan `output: standalone` (server tetap berjalan normal); dapat dialihkan ke `node .next/standalone/server.js` pada iterasi deployment berikutnya.
4. **Trust Model `Ed25519` (`ADR-04`) & `/chat` (`ADR-06`):** Tanda tangan bersifat _Platform-Signed Attestation_; pesan `/chat` dilindungi TLS 1.3 dan RBAC tanpa enkripsi aplikasi _at-rest_ guna keperluan mediasi sengketa.
5. **Temuan Transitif `prisma@7.10.1`:** `4` temuan `high` (`effect`, `mysql2`) tercatat sebagai risiko residual terpantau di `.github/dependabot.yml` hingga rilis aman Prisma 7/8 tanpa _breaking change_.
