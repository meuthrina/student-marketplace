# Laporan Praktikum Modul 12 PAW — Pengujian Otomatis, Cakupan Kode, Mutation Testing & Audit Dependensi

- **Nama:** Iman Dwi Satrio
- **NIM:** 105224029
- **Produk:** Studance (_Student-Exclusive Freelance & Micro-Project Marketplace_)
- **Repositori:** https://github.com/meuthrina/student-marketplace
- **Branch Kerja:** `praktikum/modul-12`
- **Runtime Uji:** Node.js `v24.24.0`

---

## 1. Strategi Pengujian

Strategi pengujian Studance menerapkan **piramida pengujian** (_unit_ -> _integration_ -> _E2E_) agar setiap lapisan memverifikasi kontrak yang tepat tanpa duplikasi biaya eksekusi:

1. **Unit Test (`project: unit`):** menguji fungsi murni, validasi skema Zod 4, utilitas kriptografi, helper RFC 9457, komponen klien (`LoginForm` di `jsdom`), guard otorisasi (`lib/auth/guards.ts`), dan Server Actions (`app/etalase-saya/actions.ts`, `app/admin/actions.ts`) dengan `vi.mock`. Lapisan ini cepat karena tidak menyentuh PostgreSQL.
2. **Integration Test (`project: integrasi`):** menguji Data Access Layer (`lib/dal/**`), buku besar dompet, dan Route Handlers `/api/v1/**` secara nyata terhadap basis data uji terisolasi `studance_test` menggunakan Prisma 7.
3. **End-to-End Test (`Playwright`):** menguji alur lintas peran di browser nyata (`Chromium`) terhadap server Next.js + `studance_test` untuk memverifikasi komponen yang tidak dapat dirender penuh di Vitest—terutama **async Server Components** (Next.js 16), pengalihan sesi/cookie Better Auth, _security headers_, proteksi CSRF, dan pencegahan Stored XSS.

| Fitur Inti Studance | Unit Test | Integration Test | E2E Test | Skenario Negatif |
| :--- | :--- | :--- | :--- | :--- |
| **Verifikasi `.ac.id` & KTM** | `tests/validations/schemas.test.ts`, `tests/eksternal/email.test.ts`, `tests/security/server-action-and-access.test.ts` | `tests/integration/verifikasi-dan-akses.test.ts` | `e2e/auth.setup.ts`, `e2e/alur-inti.spec.ts` | OTP salah/kedaluwarsa/replay (`422`), magic bytes palsu & `.exe` (`422`), akses antrean KTM non-Admin (`401`/`403`), IDOR berkas KTM (`403`) |
| **Etalase Jasa & Katalog Publik** | `tests/security/server-action-and-access.test.ts` (`toggleAvailabilityAction`), `tests/components/login-form.test.tsx` | `tests/integration/api-endpoints.test.ts`, `tests/integration/marketplace-ledger.test.ts` | `e2e/alur-inti.spec.ts`, `e2e/akses.spec.ts` | Akses `toggleAvailabilityAction` anonim (`401`) & non-verified (`403`) tanpa menyentuh DAL/`next/cache`, IDOR `DELETE /api/v1/jasa/[id]` & `/proyek/[id]` (`403`/`404`) |
| **Pesanan, Escrow & Dompet** | `tests/validations/schemas.test.ts`, `tests/components/client-error.test.ts` | `tests/integration/marketplace-ledger.test.ts`, `tests/integration/pesanan-ed25519.test.ts` | `e2e/akses.spec.ts` | `/dompet` tanpa sesi dialihkan ke `/masuk`, `GET /api/v1/dompet` tanpa sesi (`401` RFC 9457), saldo tidak mencukupi / manipulasi status pesanan |
| **Bukti Portofolio & Siklus Hidup Kunci Ed25519** | `tests/crypto/key-lifecycle.test.ts`, `tests/crypto/v2-primitives.test.ts`, `tests/security/server-action-and-access.test.ts` (`rotateSigningKeyAction`, `revokeSigningKeyAction`) | `tests/integration/key-lifecycle-admin.test.ts`, `tests/integration/pesanan-ed25519.test.ts` | `e2e/alur-inti.spec.ts` (tab Admin & `/api/v1/portofolio/keys`) | Rotasi/pencabutan kunci oleh non-Admin (`403`), bukti pasca-`revokedSince` (`MENCURIGAKAN`), path traversal pemuatan kunci |
| **Keamanan CSRF, XSS, Headers & Runtime** | `tests/security/env-and-origin.test.ts`, `tests/security/runtime.test.ts` | `tests/integration/api-endpoints.test.ts`, `tests/integration/api-rfc9457.test.ts` | `e2e/keamanan.spec.ts` | `POST /api/v1/jasa` dengan `Origin` asing / `Sec-Fetch-Site: cross-site` (`403` CSRF), payload Stored XSS `<img onerror=...>` ter-escape, CSP `frame-ancestors 'none'` |

---

## 2. Konfigurasi dan Data Uji

### Konfigurasi Vitest 2 Project & Root Coverage (`vitest.config.mts`)
- **Plugin bersama (`sharedPlugins`):** `react()` dan `tsconfigPaths()` didefinisikan pada level root `vitest.config.mts` dan diwarisi oleh kedua project melalui `extends: true`.
- **Project `unit`:** mencakup `tests/{validations,components,eksternal,security,crypto}/**/*.test.{ts,tsx}` dengan `environment: "node"` secara bawaan (pengujian komponen klien seperti `tests/components/login-form.test.tsx` mengaktifkan DOM melalui direktif `// @vitest-environment jsdom`).
- **Project `integrasi`:** mencakup `tests/integration/**/*.test.ts`, berjalan pada `environment: "node"` dengan `fileParallelism: false` agar transaksi dan pembersihan tabel pada `studance_test` tidak saling bertabrakan antar-file, memuat variabel lingkungan mode `test` (`loadEnv("test", process.cwd(), "")`), dan menjalankan `setupFiles: ["./tests/setup-integrasi.ts"]`.
- **Root `coverage`:** dikonfigurasi pada level root `test.coverage` (`provider: "v8"`, `reporter: ["text", "html"]`) untuk menggabungkan cakupan dari project `unit` dan `integrasi` dengan ambang `thresholds: { lines: 70, branches: 60 }`.

### Basis Data Uji `studance_test` & Safety Guard
- Basis data uji dipisahkan total dari basis data pengembangan (`studance_dev`) menggunakan `DATABASE_URL` pada `.env.test` (contoh aman tersedia di `.env.test.example` dengan `EMAIL_PROVIDER="disabled"` dan tanpa rahasia asli).
- Data sintetis disiapkan secara idempoten oleh `prisma/seed.ts` (3 akun peran: Administrator `admin@studance.local`, Mahasiswa Terverifikasi `nadia.safira@student.universitaspertamina.ac.id`, Klien `klien@studance.local`, 1 jasa `seed-service-001`, 2 proyek termasuk `seed-proj-001`, 3 transaksi dompet, dan 1 kunci penandatanganan `studance-ed25519-dev-202612`).

| Komponen | Fungsi & Tanggung Jawab |
| :--- | :--- |
| `tests/setup-integrasi.ts` | Setup per-file untuk Vitest `integrasi`: memuat `.env.test`, memblokir eksekusi (*throw Error*) jika `DATABASE_URL` tidak mengandung `"test"` atau `"_uji"`, mem-mock `server-only`, dan memutus koneksi Prisma pada `afterAll`. |
| `e2e/global-setup.ts` | Setup global satu kali sebelum suite Playwright: memvalidasi nama DB uji `studance_test`, lalu menjalankan `npx prisma migrate reset --force` (yang sekaligus mengeksekusi `prisma/seed.ts`) agar kondisi awal E2E selalu deterministik. |
| `lib/auth/guards.ts` | Penjaga otorisasi runtime aplikasi di sisi server (`requireSession`, `requireRole`, `requireVerifiedStudent`) yang selalu membaca atribut peran & status mahasiswa terbaru dari PostgreSQL dan melempar `AuthGuardError` (`401`/`403`). |

### Konfigurasi Playwright (`playwright.config.ts`)
- `workers: 1` dan `fullyParallel: false` untuk mencegah *race condition* pada `studance_test`.
- Dua project berurutan: `setup` (`e2e/auth.setup.ts`, menyimpan `storageState` cookie sesi ke `playwright/.auth/{admin,verified,user}.json`) diikuti `chromium`.
- `webServer` menjalankan `npx next start -H 127.0.0.1 -p 3000` dengan `BETTER_AUTH_URL="http://127.0.0.1:3000"` dan `EMAIL_PROVIDER="disabled"`.

---

## 3. Hasil Vitest

### Eksekusi Hijau (`unit` & `integrasi`)
- `npm run test:unit` -> **9 file uji, 69 tes lulus** (`tests/security/server-action-and-access.test.ts` menyumbang 25 tes).
- `npm run test:integrasi` -> **6 file uji, 42 tes lulus**.
- Gabungan (`npm run test:cakupan`) -> **15 file uji, 111 tes lulus**.

#### Matriks Akses `it.each` & Mocking Server Actions (`tests/security/server-action-and-access.test.ts`)
- `beforeEach` memanggil `vi.clearAllMocks()`, sementara modul `next/headers`, `next/cache`, `@/lib/auth`, `@/lib/db`, `@/security/runtime/audit-logger`, `@/lib/dal/jasa`, dan `@/lib/dal/admin` di-mock dengan `vi.hoisted` + `vi.mock`.

| Guard / Server Action | `ANON` | `USER` (Non-Verified) | `VERIFIED` | `ADMIN` | Verifikasi Tambahan |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `requireRole('ADMIN')` | `401` | `403` | `403` | `200` | `AuthGuardError.status` tervalidasi |
| `requireRole('USER')` | `401` | `200` | `200` | `403` | Atribut user dibaca ulang dari `db.user.findUnique` |
| `requireVerifiedStudent()` | `401` | `403` | `200` | `403` | Menolak akun non-`VERIFIED` |
| `toggleAvailabilityAction` | `401` | `403` | `200` | — | Pada `401`/`403`: `mockToggleAvailabilityDal`, `revalidatePath`, `revalidateTag` **tidak dipanggil** |
| `rotateSigningKeyAction`, `revokeSigningKeyAction`, `reviewKtmAction`, `resolveDisputeAction`, `takedownListingAction` | `401` | `403` | `403` | `200` | Pada `401`/`403`: seluruh mock DAL admin & `revalidatePath` **tidak dipanggil** |

### Bukti Uji Berubah Merah Saat Kontrol Dirusak (Mutation Testing)

1. **Mutation Test 1 — Bypass Kontrol Server Action (`app/etalase-saya/actions.ts`):**
   - **Mutasi:** Melewati pemanggilan DAL `toggleAvailability(nextAvailable)` (`const result = { isAvailable: nextAvailable };`).
   - **Hasil `npm run test:unit`:** **8 failed** pada `tests/security/server-action-and-access.test.ts`:
     ```text
     FAIL   unit  tests/security/server-action-and-access.test.ts > ... > toggleAvailabilityAction > menolak 401 tanpa sesi dan tidak memanggil DAL maupun revalidate
     AssertionError: promise resolved "{ isAvailable: false }" instead of rejecting
      ❯ tests/security/server-action-and-access.test.ts:259:52

     FAIL   unit  tests/security/server-action-and-access.test.ts > ... > toggleAvailabilityAction > menolak 403 untuk USER non-verified dan tidak memanggil DAL maupun revalidate
     AssertionError: promise resolved "{ isAvailable: false }" instead of rejecting
      ❯ tests/security/server-action-and-access.test.ts:272:52
     ```
   - **Pemulihan:** `git checkout -- app/etalase-saya/actions.ts` (diverifikasi bersih dengan `git diff`).

2. **Mutation Test 2 — Bypass Filter Kepemilikan Anti-IDOR (`lib/dal/berkas.ts`):**
   - **Mutasi:** Mengubah `let allowed = fileAsset.ownerId === session.userId || session.role === 'ADMIN';` menjadi `let allowed = true;`.
   - **Hasil `npm run test:integrasi`:** **1 failed** pada `tests/integration/verifikasi-dan-akses.test.ts`:
     ```text
     FAIL   integrasi  tests/integration/verifikasi-dan-akses.test.ts > ... > [IDOR-NEG-01] user lain tidak dapat membaca berkas KTM milik mahasiswa lain (403)
     AssertionError: promise resolved "{ …(4) }" instead of rejecting
      ❯ tests/integration/verifikasi-dan-akses.test.ts:260:74
     ```
   - **Pemulihan:** `git checkout -- lib/dal/berkas.ts` (diverifikasi bersih dengan `git diff`), lalu `npm run test:unit` (69/69) & `npm run test:integrasi` (42/42) kembali lulus penuh.

---

## 4. Hasil Playwright

Eksekusi `npm run test:e2e -- --reporter=list,html` setelah reset & seed `studance_test` menghasilkan **12 passed (16.3s)** (3 tes `setup` + 9 tes `chromium` pada `e2e/akses.spec.ts`, `e2e/alur-inti.spec.ts`, dan `e2e/keamanan.spec.ts`).

![Laporan HTML Playwright](image/modul-12/ss-01-playwright-report.png)

![Rincian Uji Akses Playwright](image/modul-12/ss-02-playwright-akses.png)

### Ringkasan Skenario Akses Tidak Sah & Keamanan (`e2e/akses.spec.ts` & `e2e/keamanan.spec.ts`)

| Permintaan | Akun | Status Diharapkan | Status Aktual | Alasan 401/403/404 |
| :--- | :--- | :--- | :--- | :--- |
| `GET /dompet` & `GET /admin` | Tanpa sesi (Anonim) | Redirect ke `/masuk` | Redirect ke `/masuk` | Sesi belum terautentikasi |
| `GET /api/v1/dompet` | Tanpa sesi (Anonim) | `401` (`application/problem+json`) | `401` (`application/problem+json`) | `requireSession()` menolak permintaan tanpa cookie sesi |
| `GET /admin` | `USER` (`klien@studance.local`) | Ditolak / keluar dari `/admin` | Tidak berada di `/admin`, tab kunci `0` | Peran `USER` tidak memiliki akses `ADMIN` |
| `DELETE /api/v1/jasa/seed-service-001` | `USER` (`klien@studance.local`) | `403` atau `404` | `[403, 404]` (`application/problem+json`) | Anti-IDOR: bukan pemilik jasa (`providerId !== session.userId`) |
| `DELETE /api/v1/proyek/seed-proj-001` | `VERIFIED` (Nadia Safira) | `403` atau `404` | `[403, 404]` (`application/problem+json`) | Anti-IDOR: bukan pemilik proyek (`clientId !== session.userId`) |
| `POST /api/v1/jasa` (`Origin: https://jahat.example` / `Sec-Fetch-Site: cross-site`) | `VERIFIED` (dengan cookie sah) | `403` (`application/problem+json`) | `403` (`application/problem+json`) | Proteksi CSRF `validateSameOrigin()` menolak permintaan lintas situs |

---

## 5. Cakupan Kode dan Audit Dependensi

### Cakupan Kode V8 Gabungan (`npm run test:cakupan`)
- **All files:** **Statements `75.04%`**, **Branches `62.46%`** (target `>= 60%`), **Functions `81.33%`**, **Lines `75.42%`** (target `>= 70%`).
- **Modul inti pengamanan:** `app/admin/actions.ts` (`100%`), `app/etalase-saya/actions.ts` (`100%`), `lib/auth/guards.ts` (`100%`), `lib/api/origin.ts` (`92.59%` Lines / `90%` Branch), `lib/dal/verifikasi.ts` (`93.22%` Lines), dan `lib/eksternal/email.ts` (`90.90%` Lines).
- **Analisis jujur area belum tercakup:** `lib/dal/dompet.ts` (`18.18%` Lines) dan sebagian cabang `lib/dal/jasa.ts` (`51.61%` Lines / `28.57%` Branch) serta `lib/dal/pesanan.ts` (`46.95%` Lines / `29.85%` Branch) masih menyisakan jalur *edge-case* (mis. kondisi galat driver DB, beberapa cabang paginasi/filter opsional, dan mutasi penarikan dana yang diuji lebih banyak lewat skenario integrasi parsial).

### Audit Dependensi (`docs/bukti/audit-modul-12.txt`) & Triase `prisma@7.10.1`
Eksekusi `npm audit --omit=dev --audit-level=high` pada 2026-12-25 (`EXIT_CODE_AUDIT_PROD=1`) melaporkan **4 kerentanan severity `high`** pada rantai dependensi `prisma@7.10.1` (tanpa menjalankan `npm audit fix --force` agar tidak memicu *breaking upgrade* ke `prisma@8.0.1`).

| Nama Paket & Advisory | Jalur Dependensi | Dampak di Runtime Studance | Status Keputusan |
| :--- | :--- | :--- | :--- |
| `effect <=3.22.0` (`GHSA-7589-6fvf-x4pw`, ReDoS) | `prisma` -> `@prisma/config` -> `effect` | Tidak berdampak di runtime HTTP/Server Actions Studance; `@prisma/config` hanya dipakai CLI `prisma` saat migrasi/generate | **Diterima sementara** (dipantau via Dependabot; hindari `--force` ke `prisma@8.0.1`) |
| `mysql2 <=3.24.6` (`GHSA-f763-mv98-7rv9`, SQLi `NO_BACKSLASH_ESCAPES`) | `prisma` -> `mysql2` | Tidak berdampak di runtime Studance karena basis data produksi & uji menggunakan **PostgreSQL** (`@prisma/adapter-pg` + `pg`), bukan MySQL | **Tidak terdampak di runtime** (didokumentasikan di `audit-modul-12.txt`) |

### Konfigurasi Pemantauan Otomatis (`.github/dependabot.yml`)
Repositori mengaktifkan **Dependabot v2** dengan jadwal **`weekly`** untuk 3 ekosistem (`npm`, `docker`, dan `github-actions`), batas `open-pull-requests-limit: 5` per ekosistem, serta pengelompokan pembaruan `minor` dan `patch` (`groups`) agar PR pembaruan keamanan tetap terkendali.

---

## 6. Kendala dan Penyelesaian

1. **Cakupan *branch* awal di bawah 60% (`57.32%` -> `62.46%`):** Pada eksekusi awal M12-1, `app/admin/actions.ts` baru diuji untuk `rotateSigningKeyAction` sehingga cakupan *branch* global tertahan di `57.32%`. Penyelesaian: menambahkan unit test cabang untuk `revokeSigningKeyAction`, `reviewKtmAction`, `resolveDisputeAction`, `takedownListingAction`, cabang galat non-`Error`, serta kasus user terhapus di DB (`guards.ts`) hingga menembus `62.46%`.
2. **Hoisting `vi.mock` di Vitest:** Deklarasi variabel mock di tingkat atas menyebabkan `ReferenceError` sebelum inisialisasi. Penyelesaian: memindahkan seluruh fungsi mock ke dalam `vi.hoisted(() => ({ ... }))` pada `tests/security/server-action-and-access.test.ts`.
3. **Peringatan `next start` dengan `output: standalone`:** Saat `npm run test:e2e` dijalankan, `playwright.config.ts` memunculkan peringatan bahwa `next start` tidak direkomendasikan pada mode `output: standalone`. Meski seluruh 12 tes E2E tetap lulus normal, untuk eksekusi produksi/kontainer digunakan `node server.js` sesuai `Dockerfile`.
4. **Pengaman reset basis data oleh Prisma Migrate:** `e2e/global-setup.ts` memanggil `npx prisma migrate reset --force` pada `studance_test`, sehingga memerlukan persetujuan eksplisit pengguna (`PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION`) sebelum dijalankan.
5. **Pemisahan `setup-integrasi.ts` vs `global-setup.ts`:** `tests/setup-integrasi.ts` dibuat khusus untuk Vitest `integrasi` (validasi `DATABASE_URL` + mock `server-only` + `db.$disconnect()`) agar tidak mengganggu `e2e/global-setup.ts` milik Playwright.

---

## 7. Catatan Pemanfaatan AI

- **Alat:** Gemini (Antigravity IDE).
- **Fokus Bantuan:** Penyusunan konfigurasi Vitest 2-project (`unit` & `integrasi`), skrip safety guard `tests/setup-integrasi.ts`, perluasan unit test matriks akses + mocking Server Actions (`tests/security/server-action-and-access.test.ts`), serta penulisan laporan teknis `docs/praktikum/modul-12.md`.
- **Cara Verifikasi:** Seluruh kode dan konfigurasi diverifikasi langsung melalui eksekusi lokal pada Node.js `v24.24.0`: `npx tsc --noEmit` (`0` error), `npm run test:unit` (`69/69` lulus), `npm run test:integrasi` (`42/42` lulus), `npm run test:cakupan` (`Lines 75.42%`, `Branches 62.46%`), 2 *mutation test* yang terbukti gagal merah lalu dipulihkan bersih dengan `git checkout --`, serta `npm run test:e2e` (`12/12` lulus).
