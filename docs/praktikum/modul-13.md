<!--
File docs/praktikum/modul-13.md adalah Dokumen Teknis Penutup Praktikum Modul 13 PAW (Deployment, Containerization, CI/CD, & Smoke Test) untuk produk Studance.
Acuan: docs/arsitektur.md, docs/kebutuhan.md, docs/keamanan.md, dan docs/bukti/modul-13-docker.txt
-->

# Laporan Praktikum Modul 13 PAW — Deployment, Kontainerisasi, CI/CD, & Uji Asap Produksi

- **Nama / NIM:** Iman Dwi Satrio / 105224029
- **Produk:** Studance (*Student-Exclusive Freelance & Micro-Project Marketplace*)
- **Repositori:** <https://github.com/meuthrina/student-marketplace>
- **Branch / Pull Request:** `praktikum/modul-13` (PR #13: <https://github.com/meuthrina/student-marketplace/pull/13>)
- **URL Produksi (HTTPS):** <https://studance-bice.vercel.app>
- **URL Preview (HTTPS):** <https://studance-git-praktikum-modul-13-iman-dwi-satrios-projects.vercel.app>
- **Run CI Terakhir (Hijau):** <https://github.com/meuthrina/student-marketplace/actions/runs/51821705757>

---

## 1. Konfigurasi dan Secrets

Seluruh konfigurasi sensitif dipisahkan dari kode sumber melalui *environment variables* dan Docker *secrets* (`/run/secrets/*` serta `*_FILE` yang dijembatani oleh `lib/env.ts`). Validasi sisi server dilakukan secara *fail-fast* menggunakan Zod 4 (`getServerEnv()`).

### Daftar Environment Variables

| Nama | Kegunaan | Rahasia | Lokal | CI (GitHub Actions) | Produksi (Vercel / Compose) |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `DATABASE_URL` | Koneksi PostgreSQL utama (pooled di Vercel/Neon) | Ya | `.env` (PostgreSQL Docker `127.0.0.1:5433`) | PostgreSQL 17 service container (`studance_test`) | Vercel Env (`DATABASE_URL` Neon pooled) / `/run/secrets/database_url` |
| `DATABASE_URL_UNPOOLED` | Koneksi langsung PostgreSQL tanpa pooler untuk `prisma migrate deploy` | Ya | Opsional (sama dengan `DATABASE_URL`) | Tidak wajib (fallback ke `DATABASE_URL`) | Vercel Env (`DATABASE_URL_UNPOOLED` Neon direct) |
| `BETTER_AUTH_SECRET` | Kunci penandatanganan & enkripsi sesi Better Auth (min. 32 karakter) | Ya | `.env` | `${{ secrets.AUTH_SECRET_CI }}` | Vercel Env / `/run/secrets/better_auth_secret` |
| `BETTER_AUTH_URL` | Origin kanonikal untuk validasi CSRF Better Auth & callback URL | Tidak | `http://localhost:3000` | `http://127.0.0.1:3000` | `https://studance-bice.vercel.app` (Prod) / URL Preview |
| `STUDANCE_MASTER_KEY` | Master key 256-bit (64 hex) untuk HKDF & AEAD AES-256-GCM | Ya | `.env` | `${{ secrets.STUDANCE_MASTER_KEY_CI }}` | Vercel Env / `/run/secrets/studance_master_key` |
| `SANDI_UJI` | Kata sandi akun uji sintetis pada workflow CI | Ya | `.env.test` (lokal) | `${{ secrets.SANDI_UJI }}` | Tidak dipakai di produksi |
| `EMAIL_PROVIDER` | Pemilihan adapter email transaksional (`mailtrap` / `brevo` / `resend` / `disabled`) | Tidak | `disabled` | `disabled` | `disabled` |
| `BUILD_STANDALONE` | Mengaktifkan `output: "standalone"` hanya saat build image Docker | Tidak | Tidak diset (`undefined`) | Tidak diset (`undefined`) | `1` di stage `builder` `Dockerfile` (tidak di Vercel) |

### Verifikasi Berkas `.env` di Git

Pemeriksaan berkas environment yang ter-track oleh Git memastikan tidak ada berkas `.env` maupun rahasia yang masuk ke repositori:

```powershell
$ git ls-files | Select-String -Pattern '(^|/)\.env'
.env.example
.env.test.example
```

---

## 2. Container

### Arsitektur Multi-Stage `Dockerfile` & `.dockerignore`

`Dockerfile` menggunakan 3 tahap (*multi-stage build*) berbasis `node:24-alpine` untuk menjaga ukuran image minimal dan mencegah kebocoran *build tools* maupun *secrets* ke image runtime:

1. **`deps`:** Menyalin `package.json` dan `package-lock.json`, lalu menjalankan `npm ci` secara deterministik.
2. **`builder`:** Menyalin `node_modules` dari `deps` dan kode sumber proyek, lalu menjalankan `BUILD_STANDALONE=1 DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" npm run build`. Nilai `DATABASE_URL` hanya bersifat *placeholder* build-time agar Next.js dapat melakukan kompilasi tanpa menanamkan kredensial asli ke layer image.
3. **`runner`:** Menggunakan `node:24-alpine` bersih, membuat user non-root `nextjs` (`UID 1001`) dalam grup `nodejs` (`GID 1001`), hanya menyalin `public/`, `.next/standalone/`, dan `.next/static/` dengan kepemilikan `--chown=nextjs:nodejs`, lalu menjalankan `USER nextjs` dan `CMD ["node", "server.js"]`.

Berkas `.dockerignore` memblokir `.git`, `.gitignore`, `.env`, `.env*` (kecuali `.env.example`), `node_modules`, `.next`, `out`, `coverage`, `security/*.txt`, `security/*.json`, `security/secrets/`, dan `*.tsbuildinfo` agar tidak ikut dikirim ke *Docker build context*.

### Alasan `output: "standalone"` Kondisional

Pada `next.config.ts`, `output` diatur menjadi:

```ts
output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
```

Pendekatan kondisional ini dipakai agar:
- **Docker (`BUILD_STANDALONE=1`):** Menghasilkan `.next/standalone` yang mandiri (*minimal server bundle*) untuk image `runner`.
- **Vercel / Lokal:** Tidak memaksa mode `standalone` saat Vercel menjalankan `npm run build:vercel`, sehingga integrasi *serverless/edge routing* bawaan Vercel tetap berjalan optimal tanpa konflik output.

### Hasil Build, Kebersihan Layer, & Non-Root

```text
$ docker image ls studance
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
studance:v0.3   f7bd82626f79        364MB         95.6MB

$ docker history --no-trunc studance:v0.3 | grep -iE "secret|password" || echo "CLEAN: tidak ada secret/password di layer image runner"
CLEAN: tidak ada secret/password di layer image runner

$ docker run --rm --entrypoint id studance:v0.3
uid=1001(nextjs) gid=65533(nogroup) groups=65533(nogroup),65533(nogroup)
```

### Alasan Mempertahankan `postgres:17-alpine`

Layanan `db` di `compose.yaml` tetap dipertahankan pada **`postgres:17-alpine`** (tidak dinaikkan ke versi mayor baru) agar **volume data PostgreSQL lokal tetap kompatibel** tanpa memerlukan proses *dump-restore* ulang format klaster `pg_upgrade`, serta menjaga keselarasan penuh dengan skrip *backup* dan *restore* terenkripsi `age` (`scripts/backup-studance.sh`) yang telah diuji pada milestone keamanan `sec-0.3`.

### Orkestrasi `compose.yaml` & Uji Endpoint `/api/health`

Topologi `compose.yaml` mempertahankan segmentasi dua jaringan (`frontend` dan `backend` bertipe `internal: true`), reverse proxy tunggal `Caddyfile` (`tls internal`, HSTS `max-age=31536000; includeSubDomains`, log JSON), serta rantai kesiapan **`db` (healthy) → `migrate` (Exited 0) → `app` (healthy) → `proxy`**:

```text
$ docker compose -p studance-m13 ps -a
NAME                     IMAGE                  COMMAND                  SERVICE   CREATED              STATUS                          PORTS
studance-m13-app-1       studance-m13-app       "docker-entrypoint.s…"   app       About a minute ago   Up 42 seconds (healthy)         3000/tcp
studance-m13-db-1        postgres:17-alpine     "docker-entrypoint.s…"   db        About a minute ago   Up 35 seconds (healthy)         5432/tcp
studance-m13-migrate-1   studance-m13-migrate   "docker-entrypoint.s…"   migrate   About a minute ago   Exited (0) About a minute ago
studance-m13-proxy-1     caddy:2.9-alpine       "caddy run --config …"   proxy     About a minute ago   Up 42 seconds                   0.0.0.0:80->80/tcp, [::]:80->80/tcp, 0.0.0.0:443->443/tcp, [::]:443->443/tcp, 443/udp, 2019/tcp
```

Pengujian endpoint `GET /api/health` (`app/api/health/route.ts` dengan `await connection()` dan `SELECT 1` berbatas waktu 2,5 detik via `Promise.race` + `clearTimeout`) melalui Caddy HTTPS (`https://studance.test/api/health`):

- **Saat Database Hidup (`HTTP/2 200`):**
  ```text
  HTTP/2 200
  cache-control: no-store
  content-type: application/json
  strict-transport-security: max-age=31536000; includeSubDomains

  {"status":"ok","waktu":"2026-12-25T16:52:47.035Z"}
  ```
- **Saat Database Dihentikan (`docker compose -p studance-m13 stop db` → `HTTP/2 503`):**
  ```text
  HTTP/2 503
  cache-control: no-store
  content-type: application/json
  strict-transport-security: max-age=31536000; includeSubDomains

  {"status":"gagal","komponen":"database"}
  ```

Seluruh bukti lengkap tersimpan di [modul-13-docker.txt](file:///d:/Career%20Database/04%20Projects/Academic/student-marketplace/docs/bukti/modul-13-docker.txt) dan stack uji `-p studance-m13` telah dibersihkan dengan `docker compose -p studance-m13 down -v`.

---

## 3. Migrasi Basis Data

### Eksekusi `prisma migrate deploy`

Pada orkestrasi Docker (`compose.yaml`), layanan `migrate` (berbasis target `builder`) membaca `/run/secrets/database_url` dan menerapkan migrasi secara otomatis sebelum `app` dijalankan:

```text
$ docker compose -p studance-m13 logs migrate
migrate-1  | Loaded Prisma config from prisma.config.ts.
migrate-1  | Prisma schema loaded from prisma/schema.prisma.
migrate-1  | Datasource "db": PostgreSQL database "studance_db", schema "public" at "db:5432"
migrate-1  | 2 migrations found in prisma/migrations
migrate-1  | Applying migration `20261224155549_init_studance_v2`
migrate-1  | Applying migration `20261225072736_add_signing_key_lifecycle`
migrate-1  | All migrations have been successfully applied.
```

Pada deployment Vercel, skrip `"build:vercel": "prisma generate && prisma migrate deploy && next build"` di `package.json` membangkitkan Prisma Client dan menerapkan seluruh migrasi ke Neon sebelum `next build` berjalan.

### Koneksi Unpooled (`prisma.config.ts`) & Kebijakan Produksi

Di `prisma.config.ts`, URL koneksi migrasi diatur menggunakan:

```ts
const migrationDatabaseUrl =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? env("DATABASE_URL");
```

- **Alasan `DATABASE_URL_UNPOOLED`:** Connection pooler (PgBouncer pada Neon *pooled URL*) tidak mendukung *session-level advisory locks* yang dibutuhkan oleh `prisma migrate deploy`, sehingga migrasi wajib memakai koneksi langsung (*unpooled*).
- **Alasan tidak memakai `prisma migrate dev` atau `prisma db push` di produksi:** `migrate dev` bersifat interaktif, dapat memicu *shadow database* atau *reset* bila terjadi *drift*, sedangkan `db push` melewati berkas riwayat `prisma/migrations` dan berisiko menghapus kolom/data secara diam-diam. Hanya `prisma migrate deploy` yang aman dan deterministik untuk CI maupun produksi.

---

## 4. Continuous Integration

Pipeline `.github/workflows/ci.yml` berjalan pada setiap `push` ke `main` dan setiap `pull_request` dengan prinsip *least privilege* (`permissions: { contents: read }`) menggunakan service container **`postgres:17`** (`studance_test`) dan Node.js 24 LTS.

### Urutan Langkah (Cepat ke Lambat)

1. `actions/checkout@v4` & `actions/setup-node@v4` (`node-version: 24`, `cache: npm`).
2. `npm ci` — instalasi deterministik dari `package-lock.json`.
3. `npx prisma generate` — membangkitkan `@/generated/prisma/client` sebelum pemeriksaan tipe.
4. `npm run lint && npm run typecheck` — gerbang statis cepat (ESLint & `tsc --noEmit`) agar kesalahan sintaks/tipe langsung gagal tanpa menunggu tes berat.
5. `npx prisma migrate deploy` — menyiapkan skema PostgreSQL uji.
6. `npm run test:run` — menjalankan seluruh 15 file / 111 tes unit & integrasi Vitest.
7. `npm run build` — memverifikasi kompilasi bundel produksi Next.js 16.
8. `npx playwright install --with-deps chromium` & `npm run test:e2e` — menjalankan pengujian End-to-End Playwright.
9. `actions/upload-artifact@v4` (`if: always()`) — mengunggah `playwright-report/` selama 7 hari meskipun ada langkah yang gagal untuk memudahkan *debugging*.

### Siklus Uji Gerbang CI (Merah → Hijau) & Branch Protection

- **Run Merah (Uji Gerbang CI):** <https://github.com/meuthrina/student-marketplace/actions/runs/51819587310> — Mengonfirmasi pipeline gagal dan status check `uji` memblokir *merge* ke `main` saat asersi tes gagal (dan pada run awal sebelumnya, kegagalan `TS2307`/`TS7006` karena `prisma generate` belum dijalankan sebelum `lint`/`typecheck`).
- **Run Hijau (Setelah Perbaikan / Revert):** <https://github.com/meuthrina/student-marketplace/actions/runs/51821705757> — Seluruh langkah (`lint`, `typecheck`, `test:run`, `build`, dan `test:e2e`) lulus penuh.
- **Aturan Branch Protection `main`:** Mewajibkan Pull Request sebelum merge dan mewajibkan status check `uji` berstatus hijau.

![Aturan Branch Protection main](image/modul-13/ss-01-branch-protection.png)

---

## 5. Deployment dan Uji Asap

### Pemilihan Platform & Batasan Paket Gratis

Studance di-deploy menggunakan **Vercel Hobby** (frontend + Next.js App Router API) dan **Neon Free** (PostgreSQL 17 serverless) dengan pemisahan environment variables **Production** (`main`) dan **Preview** (`praktikum/modul-13`). Hal yang diawasi pada paket gratis:
- **Neon Free:** *Compute* otomatis masuk mode *scale-to-zero (sleep)* setelah tidak ada aktivitas sehingga permintaan pertama pasca-idle dapat mengalami *cold start* singkat; penyimpanan dan jam compute bulanan terbatas untuk penggunaan non-komersial.
- **Vercel Hobby:** Dikhususkan untuk proyek non-komersial/akademik dengan batas durasi eksekusi *serverless function*.
- **Keterbatasan Filesystem *Ephemeral* Serverless:** Di Vercel, log keamanan terstruktur `stdout` JSON tetap tertangkap di **Vercel Runtime Logs**, namun berkas lokal seperti unggahan KTM di `storage/` dan file `audit.jsonl` lokal bersifat sementara (*ephemeral*) antar-invokasi; untuk skala produksi penuh, penyimpanan berkas privat perlu dipindahkan ke *object storage* (mis. S3/R2).

### Hasil Uji Asap Produksi (`https://studance-bice.vercel.app`)

Pengujian langsung terhadap URL produksi setelah deployment menunjukkan redirect HTTPS otomatis, header keamanan ketat, endpoint `/api/health` sehat (`200`), serta proteksi akses endpoint privat `/api/v1/dompet` menolak akses anonim (`401`):

```text
HTTP/1.0 308 Permanent Redirect
Location: https://studance-bice.vercel.app/

HTTP/1.1 200 OK
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload

{"status":"ok","waktu":"2026-12-25T18:10:05.996Z"}
HTTP:200
DOMPET_HTTP:401
```

*(Catatan Preview: Pada uji asap awal URL Preview `https://studance-git-praktikum-modul-13-iman-dwi-satrios-projects.vercel.app`, respons sempat mengembalikan `302` karena **Vercel Deployment Protection — Require Log In** aktif pada lingkungan Preview; setelah dinonaktifkan sesuai kebutuhan uji publik, endpoint Preview juga lulus `308`/`200`/`401`.)*

### Verifikasi Cookie Sesi Aman di Produksi

Pada pengujian login di `https://studance-bice.vercel.app/verifikasi-mahasiswa`, cookie sesi **`__Secure-better-auth.session_token`** aktif dengan atribut keamanan penuh:
- **`HttpOnly`:** `✓` (tidak dapat dibaca via JavaScript `document.cookie`, mitigasi XSS)
- **`Secure`:** `✓` (hanya dikirim melalui koneksi HTTPS terenkripsi)
- **`SameSite`:** `Lax` (perlindungan CSRF lintas situs pada permintaan mutasi)

![Cookie Sesi Secure di Vercel](image/modul-13/s-02-cookie-secure.png)

---

## 6. Kendala dan Penyelesaian

1. **Error ESLint `react-hooks/purity` di `CreateProjectForm.tsx`:** Pemanggilan `Date.now()` langsung di badan komponen memicu error lint. Diselesaikan dengan memindahkan perhitungan `deadlineDate` default ke *lazy state initializer* `useState(() => ...)`.
2. **Bug Escaping `tr -d '\r\n'` pada `compose.yaml`:** Penulisan `tr -d '\r\n'` di dalam string YAML bertanda kutip ganda pada layanan `migrate` terinterpretasi sebagai `tr -d 'rn'`, sehingga menghapus huruf `r` dan `n` dari `postgresql://...` dan memicu `P1013`. Diselesaikan dengan format *single-quoted* `'export DATABASE_URL="$$(cat /run/secrets/database_url)" && npx prisma migrate deploy'`.
3. **Kegagalan CI Awal (`TS2307`/`TS7006`) & Build Vercel (`PrismaConfigEnvError`):** Pada lingkungan CI dan Vercel yang bersih (`generated/` di-ignore Git), `lint`/`typecheck` gagal karena Prisma Client belum dibangkitkan, serta `build:vercel` pada Preview gagal saat `DATABASE_URL` belum dicentang untuk scope **Preview**. Diselesaikan dengan menambahkan `npx prisma generate` sebelum `lint`/`typecheck` di `ci.yml`, memperbarui `build:vercel` menjadi `prisma generate && prisma migrate deploy && next build`, serta mengaktifkan env vars Neon pada scope **Preview** dan **Production**.
4. **Better Auth `Invalid origin` & Redirect `302` Vercel Preview:** Login di Preview sempat ditolak dengan `Invalid origin` karena `BETTER_AUTH_URL` belum cocok dengan URL Preview yang dibuka dan `Require Log In` Vercel Protection memicu `302`. Diselesaikan dengan menyamakan `BETTER_AUTH_URL` pada masing-masing scope (Preview vs Production), melakukan *redeploy*, dan menonaktifkan proteksi login Preview.
5. **Koneksi Unpooled & `output: "standalone"` Kondisional:** `prisma.config.ts` disesuaikan menjadi `DATABASE_URL_UNPOOLED ?? DIRECT_URL ?? env("DATABASE_URL")` agar migrasi Vercel/Neon melewati pooler, dan `next.config.ts` dibuat kondisional (`BUILD_STANDALONE=1`) agar build Docker dan Vercel sama-sama berjalan tanpa konflik.

---

## 7. Catatan Pemanfaatan AI

- **Alat:** Antigravity IDE Agent (Gemini).
- **Fokus Bantuan:** Penyusunan endpoint `/api/health`, konfigurasi `output: "standalone"` kondisional, penambahan layanan `migrate` dan rantai `depends_on` di `compose.yaml`, penyusunan workflow `.github/workflows/ci.yml`, penelusuran kegagalan CI/Vercel (`prisma generate`, `Invalid origin`, scope Preview), serta penyusunan draf laporan `docs/praktikum/modul-13.md`.
- **Verifikasi Mandiri oleh Pengembang:** Seluruh perubahan diverifikasi secara nyata melalui eksekusi lokal Node `v24.24.0` (`npm run lint`, `npm run typecheck`, `npm run test:run` 15/15 file 111/111 tes), build & uji stack Docker `-p studance-m13` di Ubuntu WSL (`200`/`503` `/api/health` dan `migrate` `Exited (0)`), uji gerbang GitHub Actions (run merah `51819587310` → run hijau `51821705757`), serta uji asap HTTPS & inspeksi cookie DevTools pada `https://studance-bice.vercel.app`.
