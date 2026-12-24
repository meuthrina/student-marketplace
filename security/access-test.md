# MATRIKS UJI AKSES & KEAMANAN v2 (RBAC / ABAC / ANTI-IDOR / KRIPTO)

**Produk:** Studance — Dual-Mechanism Student Marketplace  
**Versi Arsitektur:** v2 (`init_studance_v2`, Node.js `v24.24.0`, PostgreSQL 18 `studance_test`)  
**Mata Kuliah:** Keamanan Komputasi dan Siber (`052353`) | Terintegrasi dengan PAW (`052355`) & Kriptografi (`052357`)  
**Standar Acuan:** NIST SP 800-162 (ABAC), OWASP Top 10:2025 (`A01`, `A02`, `A07`), RFC 9457 (`application/problem+json`)  
**Tanggal Eksekusi Uji:** 2026-12-25 (`npx vitest run` — **7/7 file passed, 41/41 tests passed**)

---

## 1. Ringkasan Cakupan Uji Integrasi v2

| Kategori                                         | Jumlah Uji Positif | Jumlah Uji Negatif | Total  |    Status     |
| :----------------------------------------------- | :----------------: | :----------------: | :----: | :-----------: |
| `tests/integration/verifikasi-dan-akses.test.ts` |         3          |         8          |   11   |   **PASS**    |
| `tests/integration/marketplace-ledger.test.ts`   |         3          |         5          |   8    |   **PASS**    |
| `tests/integration/pesanan-ed25519.test.ts`      |         1          |         4          |   5    |   **PASS**    |
| `tests/integration/api-rfc9457.test.ts`          |         1          |         4          |   5    |   **PASS**    |
| **Total Uji Integrasi v2**                       |       **8**        |       **21**       | **29** | **100% PASS** |

_(Rasio uji negatif terhadap positif: **21 : 8**, memenuhi ketentuan uji negatif ≥ uji positif.)_

---

## 2. Matriks Uji Akses & Keamanan v2 (Hasil Nyata)

| ID Uji             | Peran / Aktor                   | Target Resource / Endpoint                                       | Skenario                                                                     | Hasil yang Diharapkan                                        | Hasil Aktual                                |  Status  |
| :----------------- | :------------------------------ | :--------------------------------------------------------------- | :--------------------------------------------------------------------------- | :----------------------------------------------------------- | :------------------------------------------ | :------: |
| **OTP-POS-01**     | `USER` (`UNVERIFIED`)           | `lib/dal/verifikasi.ts` (`requestCampusOtp` / `verifyCampusOtp`) | Minta & verifikasi OTP 6-digit `.ac.id` sah dalam 15 menit                   | Status `OTP_SENT` → `VERIFIED`, `campusDomain` tersimpan     | `VERIFIED` & domain tersimpan di DB         | **PASS** |
| **OTP-NEG-01**     | `USER` (`UNVERIFIED`)           | `verifyCampusOtp`                                                | Verifikasi dengan kode OTP salah                                             | Ditolak `422` (`OTP_INVALID`)                                | `422 OTP_INVALID`                           | **PASS** |
| **OTP-NEG-02**     | `USER` (`UNVERIFIED`)           | `verifyCampusOtp`                                                | Verifikasi OTP kedaluwarsa (`> 15 menit`)                                    | Ditolak `422` (`OTP_INVALID`)                                | `422 OTP_INVALID`                           | **PASS** |
| **OTP-NEG-03**     | `USER` (`UNVERIFIED`)           | `verifyCampusOtp`                                                | Replay OTP yang sudah dipakai (_single-use_)                                 | Ditolak `422` (`OTP_NOT_FOUND`)                              | `422 OTP_NOT_FOUND`                         | **PASS** |
| **KTM-POS-01**     | `USER`                          | `submitKtmVerification` + volume privat `DS3`                    | Unggah PNG KTM valid                                                         | Status `PENDING`, `isEncrypted = true`, blob ≠ plaintext     | Terenkripsi `AES-256-GCM` di `DS3`          | **PASS** |
| **KTM-NEG-01**     | `USER`                          | `submitKtmVerification`                                          | Berkas _magic bytes_ palsu (PNG berekstensi `.pdf`)                          | Ditolak `422`                                                | `422` (EXTENSION_MIME_MISMATCH)             | **PASS** |
| **KTM-NEG-02**     | `USER`                          | `submitKtmVerification`                                          | Unggah ekstensi terlarang (`.exe`)                                           | Ditolak `422`                                                | `422` (EXTENSION_NOT_ALLOWED)               | **PASS** |
| **RBAC-NEG-01**    | `USER` (non-Admin)              | `lib/dal/admin.ts` (`listPendingKtmVerifications`)               | Non-admin mengakses antrean KTM Admin                                        | Ditolak `403`                                                | `403 Forbidden`                             | **PASS** |
| **RBAC-NEG-02**    | Guest (tanpa sesi)              | `lib/dal/admin.ts` (`listPendingKtmVerifications`)               | Tamu tanpa sesi mengakses fungsi Admin                                       | Ditolak `401`                                                | `401 Unauthorized`                          | **PASS** |
| **IDOR-NEG-01**    | `USER` lain                     | `lib/dal/berkas.ts` (`getAuthorizedFileForStreaming`)            | Membaca/mendekripsi berkas KTM milik user lain                               | Ditolak `403`                                                | `403 Forbidden`                             | **PASS** |
| **AUTH-POS-01**    | `ADMIN`                         | `listPendingKtmVerifications` & `getAuthorizedFileForStreaming`  | Admin sah melihat antrean & mendekripsi foto KTM                             | `200`, byte dekripsi sama dengan PNG asli                    | Identik dengan PNG asli                     | **PASS** |
| **JASA-POS-01**    | `USER` (`VERIFIED`) & Klien     | `createService` + `createRequestScope`                           | Buat jasa + paket `BASIC`, buka utas Request Scope (≥ 20 kar.)               | Jasa & `threadId` berhasil dibuat                            | `threadId` terbentuk                        | **PASS** |
| **JASA-NEG-01**    | `USER`                          | `createRequestScope`                                             | `requestScopeText` < 20 karakter                                             | Ditolak validasi Zod (`422`)                                 | Melempar galat validasi Zod                 | **PASS** |
| **PROY-POS-01**    | Klien & `USER` (`VERIFIED` UP)  | `createProject` (`CAMPUS_ONLY`) + `submitProposal`               | Buat proyek internal kampus (deposit ditahan) & ajukan proposal domain cocok | `heldBalanceIdr` bertambah, proposal `SUBMITTED` terenkripsi | Deposit `1.000.000` ditahan, `SUBMITTED`    | **PASS** |
| **PROY-NEG-01**    | `USER` (`VERIFIED` kampus lain) | `submitProposal`                                                 | Melamar proyek `CAMPUS_ONLY` dengan domain kampus berbeda                    | Ditolak `403` (`CAMPUS_SCOPE_MISMATCH`)                      | `403 CAMPUS_SCOPE_MISMATCH`                 | **PASS** |
| **PROY-NEG-02**    | `USER` pihak ketiga             | `getDecryptedProposalById`                                       | Dekripsi proposal bukan milik/proyek sendiri                                 | Ditolak `403`                                                | `403 Forbidden`                             | **PASS** |
| **PROY-POS-02**    | Klien pemilik                   | `cancelProject`                                                  | Batalkan proyek sebelum pesanan dibuat                                       | Status `CANCELLED`, `refundProjectDeposit` berjalan          | `refundBalanceIdr = 1.000.000`, `held = 0`  | **PASS** |
| **LEDGER-NEG-01**  | `USER`                          | `withdrawActiveBalance`                                          | Penarikan melebihi `activeBalanceIdr`                                        | Ditolak `LedgerError` (`409`), saldo tidak berubah           | `409 INSUFFICIENT_BALANCE`, saldo tetap     | **PASS** |
| **LEDGER-NEG-02**  | `USER`                          | `withdrawActiveBalance`                                          | Penarikan nominal `<= 0`                                                     | Ditolak `LedgerError` (`422`), saldo tidak berubah           | `422 INVALID_AMOUNT_IDR`, saldo tetap       | **PASS** |
| **ORD-POS-01**     | Klien & Penyedia                | `createOrder` → `uploadDeliverables` → `approveOrderAcc`         | Alur lengkap pesanan jasa, hash SHA-256, pencairan ACC, tanda tangan Ed25519 | `COMPLETED_ACC`, saldo pindah ke penyedia, proof valid       | `activeBalanceIdr = 400.000`, proof valid   | **PASS** |
| **ORD-NEG-01**     | `USER` pihak ketiga             | `approveOrderAcc`                                                | Non-klien mencoba menyetujui pesanan orang lain                              | Ditolak `403`                                                | `403 Forbidden`                             | **PASS** |
| **ED25519-NEG-01** | Publik                          | `verifyPortfolioProof`                                           | Verifikasi proof dengan `deliverableSha256` yang diubah                      | `valid: false` (`DELIVERABLE_HASH_MISMATCH`)                 | `valid: false`, `DELIVERABLE_HASH_MISMATCH` | **PASS** |
| **ED25519-NEG-02** | Publik                          | `verifyPortfolioProof`                                           | Verifikasi proof dengan `signature` yang dirusak (bit-flip)                  | `valid: false`                                               | `valid: false`                              | **PASS** |
| **ED25519-NEG-03** | Publik                          | `verifyPortfolioProof`                                           | Verifikasi proof dari `keyId` yang dicabut (`isRevoked = true`)              | Fail-closed: `valid: false` (`KEY_REVOKED`)                  | `valid: false`, `KEY_REVOKED`               | **PASS** |
| **API-POS-01**     | Guest                           | `GET /api/v1/jasa?page=1&limit=5`                                | Mengakses katalog jasa publik                                                | `200`, payload `{ data, meta }`                              | `200`, array `data` & `meta.page = 1`       | **PASS** |
| **API-NEG-01**     | Guest                           | `POST /api/v1/jasa`                                              | Buat jasa tanpa sesi login                                                   | `401` `application/problem+json`, tanpa `stack`              | `401` RFC 9457 tanpa `stack`                | **PASS** |
| **API-NEG-02**     | Guest                           | `POST /api/v1/dompet/withdraw`                                   | Tarik saldo tanpa sesi login                                                 | `401` `application/problem+json`, tanpa `stack`              | `401` RFC 9457 tanpa `stack`                | **PASS** |
| **API-NEG-03**     | Guest                           | `POST /api/v1/portofolio/verifikasi`                             | Payload tidak valid (`proofId` kosong, SHA bukan 64 hex)                     | `422` `application/problem+json`, tanpa `stack`              | `422` RFC 9457 tanpa `stack`                | **PASS** |
| **API-NEG-04**     | Guest                           | `POST /api/v1/portofolio/verifikasi`                             | `proofId` tidak ditemukan                                                    | `404` `application/problem+json`, tanpa `stack`              | `404` RFC 9457 tanpa `stack`                | **PASS** |

---

## 3. Catatan Isolasi & Kebersihan Basis Data

- Seluruh suite integrasi menggunakan ID & email unik berbasis `randomUUID().slice(0, 8)` serta **membersihkan seluruh entitas uji di blok `afterAll`**.
- Kunci `STUDANCE_MASTER_KEY` dan pasangan kunci `Ed25519` dibangkitkan sementara (ephemeral) di memori saat pengujian dan tidak pernah disimpan di repositori.
- Direktori penyimpanan `DS3` sementara menggunakan `os.tmpdir()` dan dihapus otomatis pada `afterAll`.
