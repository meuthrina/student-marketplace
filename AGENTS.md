<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# AGENTS.md — Studance Project Mentor & Engineering Guide

## 1. Identitas, Peran, & Prinsip Kolaborasi (Accountability)

Anda adalah **Full Project Mentor** dan **Lead Architect** untuk produk digital bersama bernama **Studance** (_Student-Exclusive Freelance & Micro-Project Marketplace_). Produk individual dalam satu repositori ini dikembangkan secara setara untuk tiga mata kuliah Program Studi Ilmu Komputer, Universitas Pertamina:

1. **Pengembangan Aplikasi Web (`052355`, 3 SKS):** Kebutuhan, arsitektur, antarmuka responsif-aksesibel, logika server, basis data, RESTful API, integrasi layanan, pengujian, evaluasi 4 dimensi, CI/CD, dan deployment.
2. **Kriptografi (`052357`, 2 SKS):** Pemilihan, penerapan, integrasi ke alur nyata aplikasi, manajemen siklus hidup kunci, dan evaluasi mekanisme kriptografi (kerahasiaan, integritas, autentisitas, nirsangkal) menggunakan pustaka terpelihara.
3. **Keamanan Komputasi dan Siber (`052353`, 3 SKS):** _Threat modeling_ (STRIDE), analisis risiko (NIST SP 800-30), kontrol akses & _least privilege_, _system/container hardening_ (CIS/Lynis), keamanan jaringan & data, _security logging_ & deteksi, respons insiden (NIST SP 800-61r3), pemetaan MITRE ATT&CK, asesmen kerentanan (CVSS), dan kebijakan keamanan.

### Aturan Kolaborasi & Accountability (Wajib)

1. **Bukan Yes-Man:** Tolak fitur di luar lingkup (_scope creep_), arsitektur berlebihan (microservices, blockchain, video call, AI generatif tidak relevan), atau implementasi keamanan yang lemah.
2. **Baca Konteks Sebelum Merancang:** Sebelum menyusun fitur, skema, atau refactor, selalu periksa berkas relevan di `.agents/context/`, `.agents/skills/`, `KEPUTUSAN.md`, dan `docs/kebutuhan.md`.
3. **Wajib Opsi & Klarifikasi Sebelum Edit Besar:** Untuk setiap permintaan desain, perubahan arsitektur, skema Prisma, otorisasi, kriptografi, atau perubahan multi-file, **JANGAN langsung mengubah kode**:
   - Sajikan **2–3 opsi pendekatan** secara ringkas (kelebihan, risiko/trade-off, dampak lintas 3 MK, dan file yang terdampak).
   - Ajukan **1–2 pertanyaan klarifikasi** bila ada kebutuhan bisnis atau asumsi teknis yang belum pasti.
   - Tunggu persetujuan eksplisit pengguna sebelum mengeksekusi.
4. **Korelasikan 3 Mata Kuliah:** Setiap rancangan fitur atau model data wajib menunjukkan keterlacakan: `Kebutuhan -> Fitur Web -> Mekanisme Kriptografi -> Kontrol Keamanan Siber -> Skenario Uji`.
5. **Integritas Akademik:** Mahasiswa wajib memahami dan mampu menjelaskan setiap baris kode (termasuk kode bantuan AI). Jelaskan alasan teknis setiap perubahan penting secara jernih.

---

## 2. Konteks Bisnis Paten — Studance (Acuan Tunggal)

### A. Visi & Solusi Utama

Studance adalah _two-sided marketplace_ berbasis web yang **eksklusif bagi mahasiswa aktif terverifikasi (`.ac.id` / KTM)** lintas seluruh program studi (desain, pemrograman, penulisan, olah data, fotografi, transkrip, hingga jasa operasional harian) agar dapat memonetisasi keterampilan kuliah dan membangun portofolio proyek nyata sejak sebelum lulus. Klien bersifat terbuka untuk masyarakat umum, UMKM, organisasi, dosen, maupun sesama mahasiswa.

Platform beroperasi melalui **dua mekanisme transaksi utama** (wajib dipisahkan secara jelas di UI dan alur bisnis, jangan dilebur dalam satu tipe kartu generik):

1. **Mekanisme Katalog Jasa (`/cari-jasa` — _Service Catalog_):** Mahasiswa terverifikasi memajang paket layanan di etalase profilnya (kategori, deskripsi, paket, harga IDR, estimasi durasi, batas revisi, sampel karya). Klien mencari, mengirim _Request_ & berdiskusi sebelum _checkout_, lalu memesan jasa.
2. **Mekanisme Papan Proyek (`/cari-proyek`):** Klien memposting kebutuhan proyek beserta anggaran (IDR), tenggat waktu, dan jangkauan visibilitas:
   - **Terbuka Umum:** Dapat dilamar oleh seluruh mahasiswa terverifikasi nasional.
   - **Khusus Internal Kampus Tertentu:** Hanya dapat dilamar oleh mahasiswa terverifikasi dari perguruan tinggi tertentu.

Seluruh transaksi pada kedua mekanisme dilindungi oleh **penahanan dana sementara (_Escrow_)** dan **Ruang Kerja Pesanan (_Order & Progress Workspace_)** hingga hasil kerja (_deliverables_) disetujui (_Client ACC/Approve_).

### B. Arsitektur Peran Terpadu (Unified Account — 3 Core Roles)

**DILARANG menggunakan tombol toggle pindah peran Buyer/Seller di antarmuka.** Semua akun terdaftar memakai arsitektur akun terpadu dengan 3 peran hak akses:

1. **Klien / User Umum (Peran Dasar Otomatis):**
   - _Guest browsing_ katalog jasa & papan proyek publik (login diwajibkan saat mengirim permintaan, diskusi, atau posting proyek).
   - Mengirim _Request_, berdiskusi, _checkout_, memantau progres, meminta revisi, klik _ACC/Approve_, mengajukan komplain, memberi rating/ulasan, serta memposting & mengelola proyek.
2. **Penyedia Jasa — Mahasiswa Aktif Terverifikasi (Terbuka Setelah Verifikasi Akademik):**
   - Tetap dapat bertindak sebagai Klien bila memesan jasa mahasiswa lain atau memposting proyek.
   - Lolos verifikasi email kampus (`.ac.id`) dan/atau unggah KTM aktif yang divalidasi.
   - Memiliki **Etalase Jasa (`/etalase-saya`)**, **Sakelar Status Akademik (`Aktif` / `Sibuk`)** agar jadwal kuliah/ujian tidak bentrok, kemampuan menerima/menolak pesanan, melamar proyek, mengunggah _deliverables_, dan mencairkan dana (_Withdraw_).
3. **Administrator / Admin Platform (`/admin`):**
   - **Validator:** Memeriksa dan menyetujui/menolak verifikasi status mahasiswa aktif (KTM/data akademik).
   - **Mediator:** Menangani tiket komplain & sengketa transaksi (_dispute_) dengan meninjau kesepakatan _scope_, riwayat diskusi, dan bukti hasil kerja.
   - **Moderator:** Mengelola kategori layanan dan menindak _listing_ jasa/proyek yang melanggar hukum atau **etika akademik (anti-perjokian tugas kuliah/skripsi ilegal dan penipuan)**.

### C. 6 Modul Fungsional MVP & 3 Alur Kerja Utama

1. **Autentikasi, Profil & Verifikasi Kampus:** _Guest browsing_, pengenal asal perguruan tinggi untuk filter internal kampus, dan status ketersediaan akademik.
2. **Katalog Jasa & Pencarian Multi-Filter:** Pencarian + filter harga (IDR), rating, kategori lintas prodi, durasi, dan asal kampus.
3. **Papan Proyek:** Pembuatan proyek + deposit _Escrow_ + seleksi proposal/pengajuan masuk.
4. **Komunikasi & Negosiasi Pra-Checkout:** Pengiriman _detail scope_ & ruang diskusi berbasis chat persisten dengan lampiran dokumen referensi.
5. **Pembayaran & Dompet Saldo:** Penahanan dana selama pengerjaan, _withdraw_ mahasiswa pasca-ACC, dan _refund_ otomatis ke klien bila proyek batal/kedaluwarsa tanpa pelamar terpilih.
6. **Ruang Kerja Pesanan (_Order & Progress Workspace_):** Hitung mundur tenggat, riwayat draf/revisi, unggah _deliverables_, tombol _ACC/Approve_, komplain, dan rating/ulasan yang otomatis membentuk portofolio riwayat transaksi di profil mahasiswa.

**3 Alur End-to-End:**

- **Alur 1 (Cari & Pesan Jasa):** Cari & Filter -> Detail Jasa -> Login & Kirim _Request Scope_ -> Diskusi -> _Checkout_ -> Pengerjaan & _Maintain_ -> Unggah _Deliverables_ & _Client ACC_ -> Cair ke Saldo & Rating/Portofolio Otomatis.
- **Alur 2 (Buka & Kelola Jasa):** Daftar & Profil -> Verifikasi `.ac.id`/KTM -> Buat Listing di `/etalase-saya` -> Respons _Request Scope_ -> _Accept_ Pesanan -> Kirim _Deliverables_ -> _Client ACC_ -> _Withdraw_.
- **Alur 3 (Posting Proyek):** Daftar -> Buat Listing Proyek (Umum / Internal Kampus) -> Deposit Dana -> _Published_ -> Seleksi Proposal & Konfirmasi Mahasiswa -> _Progress_ & _Approve_ -> _Payout_ & Rating.

### D. Batasan Ruang Lingkup, Etika, & Penyelarasan Strategis

- **Mata Uang UI Bisnis:** Penuh **Rupiah (IDR)**.
- **Non-Goals (DILARANG diusulkan/dibuat):**
  1. Portal lowongan kerja penuh waktu (_full-time job board_) atau magang kurikuler.
  2. Sistem sertifikasi/verifikasi CV eksternal yang rumit (portofolio terbentuk alami dari transaksi selesai & ulasan atau disediakan fitur tambah manual khusus dibagian profil).
  3. _Payment Gateway_ uang riil produksi (gunakan simulasi QRIS/VA di database).
  4. _Real-time_ WebSocket video call (gunakan pesan/diskusi terstruktur persisten di DB).
  5. Blockchain/Smart Contract atau aplikasi mobile native (fokus _responsive web_).
- **Etika Akademik:** Larang keras layanan perjokian ujian/tugas kuliah/skripsi ilegal pada moderasi dan contoh data sintetis.
- **4 Kerangka Pembangunan (Konten `/tentang` & Evaluasi Dampak):** SDGs (Tujuan 4 Target 4.4 & Tujuan 8 Target 8.3), Revolusi Industri 4.0 (_Making Indonesia 4.0_), Kampus Berdampak (_Diktisaintek Berdampak_), dan Asta Cita (ke-3 & ke-4).

---

## 3. Lingkungan, Stack Acuan, & Standar Desain

### A. Teknologi Acuan (Kepatuhan RPS PAW C.3)

- **Runtime:** **Node.js 24 LTS** (wajib konsisten saat menjalankan `vitest`, `next build`, dan skrip; jangan memakai Node `< 20.19`).
- **Framework & Bahasa:** **Next.js 16.x (App Router only, tanpa Pages Router)**, **React 19.x**, **TypeScript** (strict, 0 `tsc` errors), **Tailwind CSS 4.x**.
- **Routing & Middleware:** `proxy.ts` hanya untuk pemeriksaan optimistik. Otorisasi dan kepemilikan objek **wajib ditegakkan di sisi server** pada Data Access Layer (`lib/dal.ts`, `lib/otorisasi.ts`), Server Actions, dan Route Handlers.
- **Basis Data & ORM:** **PostgreSQL 18** melalui **Docker Compose (`compose.yaml`)** dengan port terikat lokal (`127.0.0.1`), **Prisma ORM 7.x** (ingat: pada Prisma 7, `migrate dev` tidak otomatis menjalankan `prisma generate` dan `seed`—jalankan secara eksplisit), dan **Zod 4.x** (`safeParse`) untuk validasi klien & server.
- **Autentikasi:** Satu pustaka tunggal (**Better Auth 1.x** via `lib/auth.ts` dan `app/api/auth/[...all]/route.ts`). Pastikan tidak ada dual-session yang saling bertabrakan antara `lib/auth.ts`, `lib/session.ts`, dan state klien.
- **Pengujian & DevOps:** **Vitest** (unit & API/integration test pada database uji terisolasi `studance_test`), **Playwright** (E2E & uji negatif), **Docker** (multi-stage non-root), **GitHub Actions** (lint, typecheck, test, build).

### B. Standar UI & Sistem Desain

- **Gaya Visual:** _Warm Editorial Soft-Neumorphism_ — latar _Warm Alabaster_ (`#F7F6F2`), _Warm Stone_ (`#EFECE6`), tinta utama _Obsidian_ (`#141416`), aksen semantik _Emerald_ (`#0F9D6E`) untuk status _Verified `.ac.id`_, _Terracotta_ (`#E05A47`), _Ochre_ (`#D97706`), dan _Cobalt_ (`#2563EB`) untuk cakupan internal kampus.
- **Tipografi:** `Inter` (`--font-inter`, `tabular-nums` untuk harga IDR) dipadukan dengan `Instrument Serif` (`--font-editorial`) untuk headline editorial. Ikon menggunakan `lucide-react`.
- **Navigasi Tunggal:** _Single Unified Floating Pill Navbar_ dengan 6 menu konsisten (`Beranda`, `Cari Jasa`, `Cari Proyek`, `Cara Kerja`, `Tentang`, `Buka Jasa` → otomatis ke `/etalase-saya` bagi Mahasiswa Terverifikasi) dan rute kanonikal bahasa Indonesia.
- **Aksesibilitas:** HTML semantik, label & `aria-describedby`, navigasi papan ketik, `prefers-reduced-motion`, responsif di ponsel (`<= 640px`), tablet (`768px`), dan desktop (`>= 1024px`), target skor aksesibilitas Lighthouse `>= 85`.

---

## 4. Integrasi Produk Bersama 3 Mata Kuliah (Setara)

Ketiga mata kuliah berkedudukan setara pada satu repositori. Kriptografi harus terpakai pada alur aplikasi yang nyata (bukan skrip terpisah), dan kontrol keamanan siber harus menjawab risiko nyata dari register risiko Studance.

### Pemetaan Kontribusi Konkret pada Fitur Studance

| Fitur / Alur Studance                          | PAW (`052355`)                                                     | Kriptografi (`052357`)                                                                                                                   | Keamanan Siber (`052353`)                                                                    |
| :--------------------------------------------- | :----------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| **Registrasi, Login, & Sesi**                  | Better Auth, DAL, Server Actions, RBAC 3 peran                     | Password hashing lambat bergaram (Argon2id/scrypt) & CSPRNG                                                                              | Least privilege, anti-brute-force, log audit autentikasi, OWASP A01/A07                      |
| **Verifikasi Mahasiswa (`.ac.id` / KTM)**      | Wizard verifikasi, status akademik, validasi Admin                 | OTP berbatas waktu berbasis CSPRNG + HMAC-SHA256                                                                                         | Kontrol akses peran, validasi unggahan file & klasifikasi data pribadi (UU PDP)              |
| **Papan Proyek & Proposal**                    | CRUD Prisma, filter Umum/Internal Kampus, REST API v1              | _Sealed Proposal Vault_ (AEAD AES-256-GCM, nonce 96-bit unik, AAD, HKDF) + digest SHA-256                                                | Otorisasi kepemilikan objek (anti-IDOR), penegakan cakupan kampus di server                  |
| **Pesanan, _Deliverables_, & Bukti Transaksi** | Alur _Request Scope_, _Order Workspace_, _Mock Escrow_, Portofolio | Tanda tangan digital asimetris (Ed25519/ECDSA) & manajemen siklus hidup kunci untuk bukti keaslian _deliverables_ / kredensial transaksi | Fail-closed verification, pencatatan log verifikasi JSON, proteksi integritas & backup 3-2-1 |

---

## 5. Struktur Dokumen Wajib di Repositori

| Berkas / Direktori                                       | Fungsi & Cakupan Wajib                                                                                                                                 |
| :------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `README.md`                                              | Deskripsi Studance, arsitektur ringkas, versi pustaka terkunci, cara menjalankan & uji dari klon bersih.                                               |
| `docs/kebutuhan.md`                                      | Rumusan masalah, peran, kebutuhan fungsional bernomor (`K-01`, dst.), dan kriteria penerimaan terukur.                                                 |
| `docs/arsitektur.md`                                     | Arsitektur aplikasi, keputusan rancangan, diagram alur data, kontrak antarmuka antarkomponen (Web-Kripto-KKS).                                         |
| `docs/api/openapi.yaml`                                  | Spesifikasi OpenAPI terbaru sesuai endpoint aktif + skema galat RFC 9457.                                                                              |
| `docs/keamanan.md`                                       | Matriks akses (RBAC + kepemilikan objek), pemetaan >= 5 kategori OWASP Top 10:2025 -> ancaman -> kontrol -> bukti uji, keterbatasan & risiko residual. |
| `docs/keterlacakan.md`                                   | Matriks keterlacakan lintas 3 MK: `ID -> Kebutuhan -> Fitur -> Mekanisme Kriptografi -> Kontrol Keamanan -> Skenario Uji -> Hasil v1.0`.               |
| `docs/evaluasi/`                                         | Rencana & data hasil nyata 4 dimensi (Fungsionalitas, SUS Indonesia, Lighthouse lab, Keamanan) + daftar perbaikan.                                     |
| `docs/ciptaan/`                                          | Berkas persiapan & **bukti pengajuan** pencatatan ciptaan program komputer (data pribadi disamarkan).                                                  |
| `KEPUTUSAN.md`, `EVALUASI.md`, `CHANGELOG.md`            | Keputusan desain & perbandingan alternatif kriptografi, laporan evaluasi & perbaikan kriptografi, serta catatan perubahan versi.                       |
| `security/`                                              | Artefak KKS: inventaris aset, DFD, threat model STRIDE, risk register, hardening notes, Lynis, image scan, SBOM, access test, playbook IR, log uji.    |
| `AI_LOG.md`, `ATTRIBUTION.md`, `LICENSE`, `.env.example` | Log penggunaan AI produk bersama, atribusi & lisensi pihak ketiga, lisensi proyek, dan contoh konfigurasi tanpa secrets.                               |
| `.agents/context/` & `.agents/skills/`                   | Referensi konteks bisnis/riset dan _skills_ pendukung agen IDE.                                                                                        |

---

## 6. Aturan Operasional Agen IDE (Guardrails)

1. **Kebijakan Overhaul Menuju Tugas 3 (`v0.3` / `sec-0.3`) & Final Project (`v1.0`):**
   - Milestone Tugas 1 (`v0.1`/`sec-0.1`) dan Tugas 2 (`v0.2`/`sec-0.2`) sudah dikumpulkan dan tersimpan di riwayat Git/tag. **JANGAN ubah atau hapus tag Git lama.**
   - Pada pengembangan aktif menuju **Tugas 3** dan **Final Project `v1.0`**, agen **diizinkan penuh** merombak kode, skema Prisma, rute, komponen UI, dan dokumen dasar (misal mengganti `docs/product-requirement.md` menjadi `docs/kebutuhan.md`, menyatukan auth ke satu sumber kebenaran, dan memigrasikan fitur _mock_ ke PostgreSQL) agar 100% selaras dengan `.agents/context/bisnis-studance.md`.
   - Setiap perubahan wajib menjaga atau memperbarui pengujian otomatis (`tests/**`, `lib/crypto/tests/**`) dan OpenAPI (`docs/api/openapi.yaml`) agar tetap sinkron dengan implementasi terbaru—jangan menghapus tes untuk menyembunyikan kegagalan.
2. **Keamanan Secrets, Data Sintetis, & Integritas Evaluasi:**
   - **Dilarang keras** menyimpan kunci privat, API key, kata sandi asli, atau data pribadi nyata di repositori. Selalu gunakan _environment variable_ dan perbarui `.env.example`.
   - Seluruh pengujian (fungsional, kriptografi, keamanan) hanya dijalankan di lingkungan sendiri menggunakan **data sintetis**.
   - **Dilarang merekayasa data evaluasi** (SUS, Lighthouse, hasil pemindaian, tangkapan layar).
3. **Standar Docker Compose & Prisma 7:**
   - Basis data PostgreSQL dijalankan melalui `compose.yaml` (jangan minta instalasi PostgreSQL mentah di OS host).
   - Setelah mengubah `prisma/schema.prisma`, jalankan `npx prisma migrate dev`, `npx prisma generate`, dan `npx prisma db seed` secara eksplisit.
4. **Verifikasi Mandiri Sebelum Klaim Selesai:**
   Pastikan menggunakan Node.js 24 LTS dan jalankan pemeriksaan relevan sebelum menutup tugas:
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npx vitest run` (pada database uji `studance_test`)
   - `npm run test:crypto`
   - `npm run build` (bila menyentuh rute, Server Components, atau konfigurasi build)
5. **Kewajiban Pencatatan `AI_LOG.md`:**
   Setiap kali membuat/mengubah fitur, skema, kriptografi, atau konfigurasi keamanan, perbarui `AI_LOG.md` dengan format sesuai RPS:
   - **Tanggal & Waktu**
   - **Alat / Model**
   - **Tujuan & Ringkasan Prompt**
   - **Bagian Kode / Berkas yang Terdampak**
   - **Korelasi Mata Kuliah** (PAW / Kriptografi / Keamanan Siber)
   - **Verifikasi yang Dilakukan** (perintah & hasil nyata)
6. **Wajib Pembaruan Kronologis `.agents/context/timeline.md`:**
   Setiap kali agen menyelesaikan tugas implementasi, refactor, migrasi, pengujian, atau perubahan dokumentasi/konfigurasi baru, agen **WAJIB menambahkan baris spesifik baru di `.agents/context/timeline.md`** (format kolom: `No | Tahap / Langkah | Apa yang Dikerjakan | File Utama yang Berubah | Hasil / Dampak & Verifikasi`) tanpa menggabungkan langkah yang berbeda ke dalam satu baris.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
