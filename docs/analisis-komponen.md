# Analisis Komponen & Arsitektur App Router — Studance v2

**Produk:** Studance — Dual-Mechanism Student Marketplace  
**Framework:** Next.js `16.5.1` (App Router + Turbopack), React `19.3`, TypeScript `5` (strict)  
**Mata Kuliah:** Pengembangan Aplikasi Web (`052355`) | Terintegrasi dengan Kriptografi (`052357`) & Keamanan Komputasi dan Siber (`052353`)  
**Acuan:** `docs/kebutuhan.md`, `docs/arsitektur.md`, `KEPUTUSAN.md`, dan `docs/api/openapi.yaml`

---

## 1. Hierarki Aktual Folder `app/` (Rute Kanonikal Bahasa Indonesia)

Seluruh halaman dan endpoint berada di `app/` (tanpa Pages Router) dengan pola **Server-First + Client Islands**:

```text
app/
├── layout.tsx                           # Root layout semantik (Server Component + <Suspense> sesi)
├── not-found.tsx                        # Halaman 404 global
├── favicon.ico
├── page.tsx                             # / — Beranda & sorotan katalog (K-01)
├── cari-jasa/
│   ├── page.tsx                         # /cari-jasa — Katalog jasa + filter searchParams (K-01)
│   └── [id]/page.tsx                    # /cari-jasa/[id] — Detail jasa, Request Scope & checkout (K-02)
├── buka-jasa/page.tsx                   # /buka-jasa — Edukasi verifikasi / redirect ke etalase (K-03)
├── etalase-saya/
│   ├── page.tsx                         # /etalase-saya — CRUD etalase mahasiswa terverifikasi (K-03)
│   └── actions.ts                       # Server Action: toggleAvailabilityAction
├── cari-proyek/
│   ├── page.tsx                         # /cari-proyek — Papan proyek Umum & Internal Kampus (K-04)
│   ├── loading.tsx                      # Skeleton pemuatan daftar proyek
│   ├── error.tsx                        # Error boundary daftar proyek
│   └── [id]/
│       ├── page.tsx                     # /cari-proyek/[id] — Detail proyek & Sealed Proposal Vault (K-05)
│       ├── loading.tsx                  # Skeleton pemuatan detail proyek
│       └── error.tsx                    # Error boundary detail proyek
├── posting-proyek/page.tsx              # /posting-proyek — Buat proyek + deposit Proteksi Dana (K-04)
├── proyek-saya/page.tsx                 # /proyek-saya — Kelola proyek, edit, batal/refund (K-04, K-05)
├── chat/
│   ├── page.tsx                         # /chat — Inbox diskusi 2-panel (K-06)
│   └── actions.ts                       # Server Actions: loadThreadMessagesAction, sendChatMessageAction
├── pesanan/page.tsx                     # /pesanan — Ruang kerja 2 tab: Klien & Penyedia Jasa (K-10)
├── dompet/page.tsx                      # /dompet — Saldo Proteksi Dana & withdraw (K-09)
├── profil/page.tsx                      # /profil — Profil & portofolio bertanda tangan Ed25519 (K-11)
├── verifikasi-mahasiswa/page.tsx        # /verifikasi-mahasiswa — Wizard OTP .ac.id & KTM (K-08)
├── admin/
│   ├── page.tsx                         # /admin — Panel Validator, Mediator, Moderator (K-12)
│   ├── AdminClient.tsx                  # Client Island 3 tab operasional Admin
│   └── actions.ts                       # Server Actions: reviewKtm, resolveDispute, takedownListing
├── masuk/page.tsx                       # /masuk — Login akun terpadu (K-07)
├── daftar/page.tsx                      # /daftar — Registrasi akun terpadu (K-07)
├── notifikasi/page.tsx                  # /notifikasi — Ringkasan status verifikasi, pesanan, & dompet
├── cara-kerja/page.tsx                  # /cara-kerja — Panduan mekanisme & Proteksi Dana
├── tentang/page.tsx                     # /tentang — Profil & penyelaras strategis Studance
├── bantuan/page.tsx                     # /bantuan — Pusat bantuan & panduan komplain
└── api/
    ├── auth/[...all]/route.ts           # Handler Better Auth 1.x (Argon2id)
    └── v1/                              # 7 kelompok REST API (OpenAPI 3.1 + RFC 9457)
        ├── jasa/
        │   ├── route.ts                 # GET, POST
        │   └── [id]/
        │       ├── route.ts             # GET, PATCH, DELETE
        │       └── request-scope/route.ts # POST
        ├── proyek/
        │   ├── route.ts                 # GET, POST
        │   └── [id]/
        │       ├── route.ts             # GET, PATCH, DELETE
        │       └── proposal/route.ts    # POST
        ├── pesanan/
        │   ├── route.ts                 # POST
        │   └── [id]/
        │       ├── deliverables/route.ts # PATCH (multipart/form-data)
        │       ├── acc/route.ts          # PATCH
        │       └── komplain/route.ts     # POST
        ├── dompet/
        │   ├── route.ts                 # GET
        │   └── withdraw/route.ts        # POST
        ├── verifikasi/
        │   ├── otp/route.ts             # POST
        │   └── ktm/route.ts             # POST (multipart/form-data)
        ├── portofolio/
        │   └── verifikasi/route.ts      # POST (Ed25519 + SHA-256)
        └── berkas/[id]/route.ts         # GET (authorized streaming volume privat DS3)
```

---

## 2. Pemilahan Server Component vs Client Component (Client Islands)

Prinsip arsitektur: pengambilan data PostgreSQL, pembacaan sesi, verifikasi RBAC/anti-IDOR, dan dekripsi kriptografi berjalan di **Server Component** atau `lib/dal/`. Direktif `'use client'` hanya dipasang pada komponen interaktif terkecil (*Client Islands*).

| Komponen / Berkas | Lingkungan | Tanggung Jawab Utama & Kontrak Data |
| :--- | :---: | :--- |
| `app/layout.tsx` (`NavbarWithSession`, `MobileNavWithSession`) | **Server** | Kerangka HTML5, font `Inter`/`Instrument Serif`, skip link WCAG, serta membaca sesi awal via Better Auth + `db.user.findUnique` di dalam `<Suspense>`. |
| `app/page.tsx`, `app/cari-jasa/page.tsx`, `app/cari-proyek/page.tsx` | **Server** | Merender beranda dan katalog terfilter langsung dari `lib/dal/jasa.ts` & `lib/dal/proyek.ts` menggunakan `searchParams` async. |
| `app/buka-jasa/page.tsx`, `app/etalase-saya/page.tsx`, `app/posting-proyek/page.tsx`, `app/proyek-saya/page.tsx` | **Server** | Menegakkan guard `requireSession()` / `studentStatus === 'VERIFIED'` dan melakukan `redirect()` di server sebelum mengirim HTML ke klien. |
| `app/chat/page.tsx`, `app/pesanan/page.tsx`, `app/dompet/page.tsx`, `app/profil/page.tsx`, `app/verifikasi-mahasiswa/page.tsx`, `app/admin/page.tsx`, `app/notifikasi/page.tsx` | **Server** | Memvalidasi sesi/peran (`ADMIN` untuk `/admin`), mengambil data milik pengguna dari `lib/dal/` & `db`, dan meneruskan DTO minimal ke *Client Island*. |
| `components/layout/Footer.tsx`, `components/ui/*` (`Avatar`, `Badge`, `ScopeBadge`, `VerifiedBadge`) | **Server** | Primitif tampilan murni tanpa *state* interaktif klien. |
| `components/layout/Navbar.tsx`, `NavbarLinks.tsx`, `NavbarProfileDropdown.tsx`, `NavbarTabletDrawer.tsx`, `NavbarMobileActions.tsx`, `MobileNav.tsx` | **Client** | Navigasi aktif (`usePathname`), dropdown akun, drawer mobile, dan aksi *sign-out* ke `POST /api/auth/sign-out`. |
| `components/features/home/HeroSection.tsx`, `HomeClientCatalog.tsx` | **Client** | Hero CTA dan tab sorotan terpisah antara **Katalog Jasa** dan **Papan Proyek** berbasis data server. |
| `components/features/auth/LoginForm.tsx`, `RegisterForm.tsx` | **Client** | Validasi klien, indikator kekuatan kata sandi, dan submit langsung ke `/api/auth/sign-in/email` & `/api/auth/sign-up/email`. |
| `components/features/auth/VerifyStudentWizard.tsx` | **Client** | Wizard verifikasi hibrida: jalur **OTP `.ac.id`** (`POST /api/v1/verifikasi/otp`) dan unggah **Foto KTM** (`POST /api/v1/verifikasi/ktm`). |
| `components/features/services/ServiceDetailClient.tsx` | **Client** | Pemilihan paket (`BASIC`/`STANDARD`/`PREMIUM`), form **Request Scope** (`POST /api/v1/jasa/[id]/request-scope`), dan checkout (`POST /api/v1/pesanan`). |
| `components/features/services/EtalaseSayaClient.tsx` | **Client** | CRUD layanan milik sendiri (`/api/v1/jasa`, `/api/v1/jasa/[id]`) dan sakelar `Aktif`/`Sibuk` (`toggleAvailabilityAction`). |
| `components/features/projects/ProjectDetailClient.tsx`, `ProposalBidForm.tsx` | **Client** | Pengajuan proposal terenkripsi (`POST /api/v1/proyek/[id]/proposal`), tampilan proposal terdekripsi bagi pemilik proyek, dan seleksi proposal (`POST /api/v1/pesanan`). |
| `components/features/client/CreateProjectForm.tsx` | **Client** | Form publikasi proyek (`PUBLIC` / `CAMPUS_ONLY` + `targetCampusDomain`) ke `POST /api/v1/proyek` dengan error per field RFC 9457. |
| `components/features/projects/ProyekSayaClient.tsx` | **Client** | Manajemen proyek milik klien: edit (`PATCH /api/v1/proyek/[id]`) dan batal/refund (`DELETE /api/v1/proyek/[id]`). |
| `components/features/chat/ChatWorkspace.tsx` | **Client** | Inbox diskusi 2-panel, sinkron `?threadId=`, unduh lampiran (`/api/v1/berkas/[id]`), dan pengiriman pesan via Server Action. |
| `components/features/pesanan/PesananWorkspace.tsx` | **Client** | Ruang kerja 2 tab (**Sebagai Klien** & **Sebagai Penyedia Jasa**): unggah deliverables, tombol **ACC** (`Ed25519`), dan pengajuan komplain. |
| `components/features/dompet/DompetClient.tsx` | **Client** | 3 kartu saldo IDR (**Saldo Aktif**, **Dana Ditahan**, **Saldo Refund**), tabel riwayat mutasi, dan form withdraw (`POST /api/v1/dompet/withdraw`). |
| `components/features/portofolio/PortfolioVerifyModal.tsx` | **Client** | Modal verifikasi keaslian **Ed25519** & pencocokan SHA-256 melalui `POST /api/v1/portofolio/verifikasi`. |
| `app/admin/AdminClient.tsx` | **Client** | 3 tab operasional Admin (**Validasi KTM**, **Mediasi Sengketa**, **Moderasi Listing**) terhubung ke Server Actions di `app/admin/actions.ts`. |

---

## 3. File Khusus App Router, `proxy.ts`, & Kompatibilitas Next.js 16

1. **File Khusus (`loading.tsx`, `error.tsx`, `not-found.tsx`):**
   - `app/cari-proyek/loading.tsx` dan `app/cari-proyek/[id]/loading.tsx` menampilkan *skeleton* saat server mengambil data.
   - `app/cari-proyek/error.tsx` dan `app/cari-proyek/[id]/error.tsx` menjadi *error boundary* lokal dengan aksi `reset()` tanpa merusak seluruh halaman.
   - `app/not-found.tsx` menangani rute tidak ditemukan (HTTP `404`) secara konsisten.

2. **Penjaga Optimistik `proxy.ts`:**
   - Menggunakan konvensi Next.js 16 (`proxy.ts`) untuk memeriksa keberadaan cookie sesi Better Auth (`getSessionCookie`) sebelum request diteruskan pada **9 rute privat**: `/proyek-saya`, `/posting-proyek`, `/etalase-saya`, `/pesanan`, `/dompet`, `/chat`, `/profil`, `/verifikasi-mahasiswa`, dan `/admin`.
   - `proxy.ts` bersifat **optimistik saja**; penegakan autentikasi, peran (`ADMIN`), status verifikasi (`VERIFIED`), dan kepemilikan objek (*anti-IDOR*) tetap wajib dilakukan di server melalui `lib/auth/guards.ts` dan `lib/dal/*`.

3. **Kompatibilitas Next.js 16 (`cacheComponents`, `async params`/`searchParams`):**
   - `next.config.ts` mengaktifkan `cacheComponents: true` dan `partialPrefetching: true`.
   - `export const dynamic = 'force-dynamic'` tidak kompatibel dengan `cacheComponents`, sehingga rute dinamis yang membaca sesi/DB/`searchParams` mengekspor **`export const instant = false;`** (17 halaman dinamis).
   - Pembacaan sesi di `app/layout.tsx` dibungkus `<Suspense>` agar halaman statis (`/_not-found`, `/cara-kerja`, `/tentang`, `/bantuan`, `/daftar`) tetap ter-prerender parsial (`◐`).
   - Seluruh `params` dan `searchParams` pada `page.tsx` serta `context.params` pada Route Handler diakses secara asinkron (`await params`, `await searchParams`).
