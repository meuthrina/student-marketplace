# AI Log: Catatan Pemanfaatan Kecerdasan Artifisial (AI Assistant)

**Nama Produk:** Studance — Student Freelance Marketplace Platform (MVP)  
**Pemilik Proyek / Pengembang:** Iman Dwi Satrio (NIM: 105224029)  
**Program Studi / Universitas:** Ilmu Komputer, Universitas Pertamina  
**Mata Kuliah Terkait:**

1. Pengembangan Aplikasi Web (Kode MK: 52355)
2. Kriptografi (Kode MK: 52357)
3. Keamanan Komputasi dan Siber (Kode MK: 52353)

---

## Pernyataan Tanggung Jawab & Etika Akademis

Sesuai dengan ketentuan RPS MK Pengembangan Aplikasi Web, Kriptografi, dan Keamanan Komputasi & Siber Universitas Pertamina:

- Penggunaan AI Assistant (Gemini) dimanfaatkan sebagai _Full Project Mentor_, _Thought Partner_, dan _Drafting Assistant_.
- Seluruh keputusan arsitektur, pemodelan ancaman, justifikasi nilai risiko, penanganan aksesibilitas WCAG 2.2 AA, serta validasi kebenaran logika/skrip adalah **tanggung jawab penuh pengembang (mahasiswa)**.
- Mahasiswa sanggup mempertahankan dan mempertanggungjawabkan setiap bagian dari kode, artefak DFD, model ancaman STRIDE, register risiko, serta modul pengujian kriptografi saat demonstrasi dan evaluasi produk.

---

## Log Riwayat Penggunaan AI — Section 1: Pengembangan Aplikasi Web (Tugas 1 PAW - Pekan 1–3)

### Tahap 1: Grounding Arsitektur Antarmuka & Token Design System

- **Tanggal / Tanggal Interaksi:** 10–12 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 PAW (Sub-CPMK 2 - Antarmuka Web Responsif & Aksesibel)
- **Prompt / Permintaan Pengguna:**
  Merancang token CSS _Liquid Glassmorphism_ (`styles/globals.css`), pengunci aksesibilitas WCAG 2.2 AA (`focus-visible` & `prefers-reduced-motion`), serta Component Tree React sesuai slide materi PAW Pekan 3.
- **Hasil & Luaran AI:**
  Draf token CSS, komponen atomik (`VerifiedBadge.tsx` & `ScopeBadge.tsx`), serta diagram Mermaid React Component Tree yang membedakan _Server Components_ dan _Client Components_ (`"use client"`).
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Mengoreksi dan memisahkan sintaks CSS agar tidak terbungkus markdown code block yang memicu `CssSyntaxError` pada Next.js Turbopack.
  - Memastikan rasio kontras warna lencana (_Emerald Verified_ & _Amber Scope_) memenuhi batas aksesibilitas minimum 4.5:1.

### Tahap 2: Layout Global & Fitur Beranda Catalog

- **Tanggal / Tanggal Interaksi:** 11–12 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 PAW (Sub-CPMK 2 - Layout & Reusable Components)
- **Prompt / Permintaan Pengguna:**
  Membangun `Navbar.tsx` dengan _Context Role Switcher_ (`[ 🎓 Freelancer | 💼 Klien ]`), `MobileNav.tsx` (Glass Bottom Bar), `HeroSection.tsx`, `ScopeFilterBar.tsx`, `ProjectCard.tsx`, `ServiceCard.tsx`, dan `app/page.tsx`.
- **Hasil & Luaran AI:**
  Kode TypeScript modular untuk seluruh komponen layout dan fitur beranda dengan pencarian dan penyaringan data tiruan (`mockData.ts`).
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Mengintegrasikan React `<Suspense>` boundary pada `MobileNav.tsx` untuk mencegah galat prerendering `usePathname()` saat build.

### Tahap 3: Detail Proyek, Modal Bidding, & Verifikasi Kampus

- **Tanggal / Tanggal Interaksi:** 12 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 PAW (Sub-CPMK 2 - Routing, Form Validation, & Multi-page)
- **Prompt / Permintaan Pengguna:**
  Membangun rute detail proyek `app/projects/[id]/page.tsx` dengan modal proposal (`BidModalForm`), serta rute verifikasi email kampus & token OTP `app/(auth)/auth/verify-student/page.tsx`.
- **Hasil & Luaran AI:**
  Kode TypeScript untuk halaman detail proyek, validasi masukan modal (biaya, durasi, proposal, lampiran 5MB), dan alur multi-step verifikasi OTP.
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Melakukan refactoring penanganan `use(params)` menggunakan React `<Suspense>` boundary untuk kepatuhan Next.js 15+ App Router.
  - Memperbaiki struktur direktori Route Group `app/(auth)/auth/verify-student/page.tsx` agar rute URL `http://localhost:3000/auth/verify-student` dapat diakses tanpa galat 404.

---

## Log Riwayat Penggunaan AI — Section 2: Keamanan Komputasi & Siber (Tugas 1 KKS - Pekan 1–3)

### Tahap 1: Grounding Arsitektur & Perancangan DFD Level 0

- **Tanggal / Tanggal Interaksi:** 9 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 KKS (Sub-CPMK 1 - Inventaris Aset & DFD)
- **Prompt / Permintaan Pengguna:**
  Melakukan formulasi arsitektur DFD Level 0 dan Trust Boundaries untuk MVP Student Freelance Marketplace (Next.js + PostgreSQL + Docker Host).
- **Hasil & Luaran AI:**
  Saran notasi baku DFD (Shostack), pemetaan 3 Trust Boundaries (TB1 Public, TB2 Docker Host, TB3 Internal Data), katalog 3 External Entities, 2 Processes, 3 Data Stores, dan 10 Data Flows.
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Mengoreksi dan menyesuaikan entitas DFD agar mencerminkan kondisi riil MVP kampus (misal: penambahan verifikasi domain email kampus Universitas Pertamina).
  - Menggambar DFD secara manual/visual dan menyimpannya sebagai berkas gambar `security/assets/data-flow-diagram.png`.
  - Menyusun berkas `security/docs/data-flow-diagram.md` yang memuat penataan tabel notasi, deskripsi elemen, dan contoh konkret _data flow_.

### Tahap 2: Pemodelan Ancaman (STRIDE-per-Element)

- **Tanggal / Tanggal Interaksi:** 9 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 KKS (Sub-CPMK 1 - Analisis STRIDE)
- **Prompt / Permintaan Pengguna:**
  Mengidentifikasi minimal 10 ancaman STRIDE pada elemen DFD yang melintasi Trust Boundaries sesuai format baku NIST SP 800-30 / Adam Shostack.
- **Hasil & Luaran AI:**
  Draf 11 _Threat Statements_ (T-01 s.d. T-11) yang memuat elemen DFD, kategori STRIDE, klausa ancaman, dan aset terdampak.
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Meninjau _Threat Statements_ agar tidak sekadar memuat kelas kerentanan (_vulnerability_), melainkan secara spesifik memuat _threat source_, _tindakan_, _elemen_, _kelemahan_, dan _dampak_ (NIST format).
  - Memastikan konsistensi penamaan ID `T-01` s.d. `T-11` pada berkas `security/threat-model.md`.

### Tahap 3: Risk Assessment & Risk Register (NIST SP 800-30)

- **Tanggal / Tanggal Interaksi:** 9 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 KKS (Sub-CPMK 1 - Risk Register & Prioritasi)
- **Prompt / Permintaan Pengguna:**
  Menilai _Likelihood_ (L) dan _Impact_ (I) untuk 11 ancaman, menentukan 5 risiko prioritas _Very High_, serta merumuskan rencana kontrol yang terhubung ke tugas akademis 3 mata kuliah.
- **Hasil & Luaran AI:**
  Tabel Risk Register (R-01 s.d. R-11) dengan justifikasi L dan I satu kalimat, penetapan 5 risiko _Very High_ (R-01, R-02, R-03, R-04, R-05), dan pemetaan kontrol ke Tugas 2–4.
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Menguji kelayakan penilaian risiko pada skala resmi Tugas 1 KKS ($L \times I$).
  - Memastikan 5 risiko prioritas secara nyata mencerminkan risiko kritis produk _Student Freelance Marketplace_ (misal: proteksi port 5432 basis data, IDOR pada Next.js, webshell pada upload portofolio, brute force auth, dan forge token verifikasi mahasiswa).
  - Menyusun berkas `security/risk-register.md`.

---

## Log Riwayat Penggunaan AI — Section 3: Kriptografi (Tugas 1 Kriptografi - Pekan 1–3)

### Tahap 1: Pemetaan Kebutuhan Kriptografi & Komponen Dasar

- **Tanggal / Tanggal Interaksi:** 12 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 Kriptografi (Sub-CPMK 3 - Komponen Dasar & Vektor Uji)
- **Prompt / Permintaan Pengguna:**
  Merancang modul fungsi kriptografi dasar yang terhubung langsung dengan _Threat Model_ Keamanan Siber (`T-10`: pemalsuan token lencana mahasiswa & `T-04`: penyangkalan integritas bukti pengerjaan proyek).
- **Hasil & Luaran AI:**
  - Pustaka logika `src/lib/crypto/token-verifier.ts` (HMAC-SHA256 untuk lencana mahasiswa terkanonisasi)[cite: 125, 137, 140].
  - Pustaka logika `src/lib/crypto/document-signer.ts` (SHA-256 Digest untuk verifikasi integritas bukti proyek)[cite: 125, 137, 140].
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Menggunakan modul native `node:crypto` guna menjamin keamanan engine V8 dan menghindari dependensi _third-party_ yang rentan _supply chain attack_[cite: 125, 133].
  - Menyelaraskan kanonisasi string input pada generator HMAC agar mendukung sifat deterministik _Test Vector_[cite: 125, 137].

### Tahap 2: Formulasi Skenario Uji & Troubleshooting Runner

- **Tanggal / Tanggal Interaksi:** 12 Oktober 2026
- **Asisten AI:** Gemini (Role: Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 1 Kriptografi (Sub-CPMK 3 - Minimal 3 dari 4 Uji Berhasil)
- **Prompt / Permintaan Pengguna:**
  Menyusun skrip pengujian unit 4 skenario (`U-10A`, `U-10B`, `U-12`, `K-01`), mengatasi galat `ERESOLVE peer dependency` pada npm, serta mengatasi galat `rolldown / node:util styleText` pada Vitest[cite: 125, 127, 137].
- **Hasil & Luaran AI:**
  Saran penggunaan `--legacy-peer-deps` dan konversi runner pengujian menggunakan `tsx` + `node:assert`[cite: 127].
- **Tindakan & Validasi Pengembang (Mahasiswa):**
  - Mengganti bundler Vitest/Vite dengan `tsx` agar eksekusi pengujian ringan, bebas bentrok versi Node.js lokal, dan lulus 100% pada 4 skenario uji[cite: 124, 127].
  - Memperbarui tabel pengujian pada `README.md` sehingga secara eksplisit menampilkan 4 skenario uji Kriptografi terhubung ke ID Ancaman.

---

## Ringkasan Integrasi AI pada Artefak Tugas 1 PAW, KKS, & Kriptografi

| Nama Berkas Artefak                       | Kontribusi AI Assistant                                                     | Penyelarasan & Validasi Mahasiswa                                                          |
| :---------------------------------------- | :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| `styles/globals.css`                      | Usulan token warna dan utility class glassmorphism.                         | Pembersihan sintaks CSS dari karakter markdown pendukung Turbopack.                        |
| `components/ui/*`                         | Draf komponen `VerifiedBadge.tsx` dan `ScopeBadge.tsx`.                     | Penyesuaian rasio kontras warna dan atribut aksesibilitas WCAG 2.2 AA.                     |
| `components/layout/*`                     | Draf `Navbar.tsx`, `MobileNav.tsx`, dan `Footer.tsx`.                       | Pembungkusan `MobileNav` dengan React `<Suspense>` boundary.                               |
| `app/projects/[id]/page.tsx`              | Draf halaman detail proyek dan modal `BidModalForm`.                        | Pembungkusan `use(params)` dengan React `<Suspense>` boundary untuk Next.js 15+.           |
| `app/(auth)/auth/verify-student/page.tsx` | Draf formulir input email kampus dan blok OTP.                              | Penyesuaian struktur direktori folder agar URL `/auth/verify-student` berfungsi tanpa 404. |
| `security/data-flow-diagram.md`           | Draf struktur teks, penjelasan legenda DFD, dan contoh konkret aliran data. | Verifikasi kesesuaian dengan arsitektur Next.js + PostgreSQL + Docker Host.                |
| `security/threat-model.md`                | Draf 11 entri STRIDE-per-Element dengan sintaks NIST SP 800-30.             | Pemastian ketiadaan duplikasi ID (`T-01` s.d. `T-11`) dan validitas klausa ancaman.        |
| `security/risk-register.md`               | Draf perhitungan skor risiko ($L \times I$) dan usulan rencana mitigasi.    | Penyesuaian skala resmi KKS dan penetapan 5 risiko prioritas utama (_Very High_).          |
| `src/lib/crypto/*`                        | Draf logika fungsi `token-verifier.ts` dan `document-signer.ts`.            | Penggunaan `node:crypto` native dan kanonisasi payload deterministik.                      |
| `lib/crypto/tests/*`                      | Draf skrip unit test 4 skenario uji kriptografi.                            | Migrasi ke `tsx` + `node:assert` untuk hasil pengujian 100% PASS.                          |
| `AI_LOG.md`                               | Draf format catatan transparansi penggunaan AI 3 mata kuliah.               | Pengisian riwayat prompt, tanggal, dan pengesahan etika akademis terintegrasi.             |

| `AGENTS.md` & `.agents/skills/project-mentor/SKILL.md` | Inisialisasi berkas konfigurasi AI Assistant / Full Project Mentor & Engineering Guide. | Penyelarasan batasan MVP, roadmap 3 mata kuliah, dan guardrails operasional agen IDE. |

---

## Log Riwayat Penggunaan AI — Section 4: Konfigurasi Agen IDE & Project Mentor (Pekan 4)

### Tahap 1: Inisialisasi Guardrails & Engineering Guide Agen

- **Tanggal / Waktu Interaksi:** 29 Oktober 2026
- **Komponen / Berkas yang Dimodifikasi:**
  - `AGENTS.md`
  - `.agents/skills/project-mentor/SKILL.md`
  - `AI_LOG.md`
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menetapkan peran sistem agen sebagai _Full Project Mentor_ dan _Lead Architect_.
  - Mengunci batasan produk MVP (dilarang payment gateway riil, instant messaging/call, blockchain, mobile native).
  - Menetapkan Docker Compose PostgreSQL sebagai _single source of truth_ basis data.
  - Menegakkan kewajiban verifikasi tipe (`tsc --noEmit`) dan pencatatan audit log `AI_LOG.md`.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Pembatasan scope MVP, arsitektur Next.js App Router, Prisma ORM via Docker.
  - **Kriptografi:** Roadmap token OTP HMAC-SHA256, digest integritas SHA-256, dan tanda tangan digital.
  - **Keamanan Komputasi & Siber:** Kontainerisasi Docker non-root, isolasi database port lokal, audit logging terstruktur.

---

## Log Riwayat Penggunaan AI — Section 5: Keamanan Komputasi & Siber (Pekan 4 - Autentikasi, Kontrol Akses, & Hak Akses Linux)

### Tahap 1: Penyusunan Artefak RBAC/ABAC, Baseline Hardening Linux, & Pemutakhiran Skema Kata Sandi NIST

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Komponen / Berkas yang Dimodifikasi:**
  - `security/access-test.md` (Baru dibuat)
  - `security/hardening-notes.md` (Baru dibuat)
  - `lib/skema.ts` (Diperbarui)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Matriks Akses & Uji Negatif (`security/access-test.md`):** Menyusun pemetaan hak akses per peran (_Guest_, _Student_, _Client_, _Admin_) dan kebijakan ABAC untuk _Campus-Specific Projects_ serta _Separation of Duty_ guna memitigasi risiko prioritas **R-02** (_Broken Access Control / Elevation of Privilege_). Dilengkapi 5 skenario uji negatif (_Negative Testing_) untuk memvalidasi penolakan akses tidak sah.
  - **Baseline Pengerasan Linux (`security/hardening-notes.md`):** Mendokumentasikan kepatuhan konfigurasi akun non-root `deploy:app`, audit UID 0 (`/etc/passwd`), pembatasan permission berkas `.env` (`chmod 640`), konfigurasi sudo terbatas via `/etc/sudoers.d/deploy`, dan protokol uji negatif `sudo -u nobody cat .env` -> `Permission denied`. Menjadi artefak persiapan Tugas 2 (milestone `sec-0.2`).
  - **Pemutakhiran Skema Password (`lib/skema.ts`):** Menyelaraskan `loginSchema`, `registerSchema`, dan `skemaMasuk` dengan rekomendasi NIST SP 800-63B-4 dengan menambahkan batas maksimal 64 karakter (`.min(8).max(64)`) tanpa membatasi penggunaan _password manager_, autofill, atau paste melalui aturan komposisi kaku.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Pemenuhan Sub-CPMK 3 (prinsip _least privilege_, _fail-safe defaults_, mitigasi ancaman STRIDE _Elevation of Privilege_, kontrol hak akses Linux, dan audit pra-Lynis).
  - **Pengembangan Aplikasi Web (PAW):** Penguatan validasi bentuk Zod v4 pada sisi klien/server dan penyiapan fondasi pengujian RBAC pada Server Actions.
  - **Kriptografi:** Standardisasi masukan kredensial kata sandi sebagai persiapan integrasi salt dan _slow hash_ (Argon2id) pada roadmap Tugas 2.

---

## Log Riwayat Penggunaan AI — Section 6: Keamanan Komputasi & Siber (Pekan 5 - Audit Lynis Baseline & Hardening OS / SSH / Patch Management)

### Tahap 1: Analisis Audit Lynis Baseline, Pemetaan Risk Register, & Drop-in Hardening SSH

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Cybersecurity & Systems Engineering Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Latihan 2 & Persiapan Tugas 2 KKS (Sub-CPMK 3 - System Hardening OS, SSH, Patch Management, & Lynis)
- **Komponen / Berkas yang Dimodifikasi:**
  - `security/lynis-before.txt` (Dianalisis metrik baseline awal: Skor 66/100, 244 tes, 1 warning, 37 suggestions)
  - `security/config/00-hardening.conf` (Baru dibuat sebagai drop-in config SSH acuan CIS Benchmark Level 1)
  - `security/hardening-notes.md` (Diperbarui dengan Section 8: Ringkasan Eksekutif Lynis, Pemetaan Temuan vs Risk Register, Rencana Pengerasan SSH, & Patch Management)
  - `AI_LOG.md` (Diperbarui)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Analisis Baseline Lynis (`security/lynis-before.txt`):** Mengekstrak Hardening Index baseline awal sistem operasi Ubuntu 26.04 LTS (skor 66/100) dan mengidentifikasi titik lemah utama seperti ketiadaan konfigurasi SSH saat baseline, paket sistem yang membutuhkan patch (`PKGS-7392`), izin direktori cron yang longgar (`FILE-7524`), dan ketiadaan login banner hukum (`BANN-7126`).
  - **Pemetaan Temuan vs Risk Register (`security/risk-register.md`):** Memetakan 7 temuan audit ke matriks risiko produk Studance (termasuk korelasi ke risiko prioritas R-01, R-02, R-04, R-08, dan R-10). Menetapkan keputusan beralasan: 5 kontrol diterapkan secara konkrit dan 2 kontrol diterima/ditunda sebagai _residual risk_ (malware scanner & partisi terpisah) dengan pertimbangan batasan lingkungan lab WSL2 / kontainer Docker.
  - **Drop-in Config SSH CIS Level 1 (`security/config/00-hardening.conf`):** Menyusun konfigurasi drop-in berbasis prinsip _First Match Wins_ yang menonaktifkan root login (`PermitRootLogin no`), menonaktifkan autentikasi password (`PasswordAuthentication no`, `KbdInteractiveAuthentication no`), mewajibkan kunci publik (`PubkeyAuthentication yes`), membatasi user ke `deploy` (`AllowUsers deploy`), membatasi percobaan login (`MaxAuthTries 3`), mempersingkat grace time (`LoginGraceTime 30`), dan mematikan X11 forwarding (`X11Forwarding no`).
  - **Rencana Patch Management & Uji Negatif:** Mendokumentasikan 3 lapisan patching (OS host via `apt`/`unattended-upgrades`, image Docker, dan npm dependencies), deteksi `/var/run/reboot-required`, uji sintaks `sshd -t`, verifikasi runtime `sshd -T`, serta 2 skenario uji negatif penolakan autentikasi password dan login root.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Pemenuhan Sub-CPMK 3 (pengurangan attack surface host OS, pengerasan SSH mengacu CIS Benchmark, penerapan defense-in-depth berbasis kasus _regreSSHion_ CVE-2024-6387, penyiapan bukti pemindaian pra-hardening untuk Tugas 2 milestone `sec-0.2`).
  - **Kriptografi:** Penerapan autentikasi asimetris berbasis public key cryptography (Ed25519) menggantikan kata sandi konvensional pada akses remote server.
  - **Pengembangan Aplikasi Web (PAW):** Menjaga ketersediaan (_availability_) dan stabilitas server hosting aplikasi Next.js serta container PostgreSQL selama proses hardening dan automasi patch berkala.

### Tahap 2: Iterasi Pengerasan Sistem Lanjutan (Peningkatan Lynis Index > 70 Menuju 80)

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Cybersecurity & Systems Engineering Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 KKS (Sub-CPMK 3 - Hardening OS & Container, Indeks Lynis Minimal 70)
- **Komponen / Berkas yang Dimodifikasi:**
  - `/etc/ssh/sshd_config.d/00-hardening.conf` & `security/config/00-hardening.conf` (Penambahan kontrol CIS: `AllowTcpForwarding no`, `AllowAgentForwarding no`, `ClientAliveCountMax 2`, `ClientAliveInterval 300`, `LogLevel VERBOSE`, `MaxSessions 2`, `TCPKeepAlive no`, `Banner /etc/issue.net`)
  - `/etc/issue` & `/etc/issue.net` (Pemasangan banner peringatan akses sistem resmi Studance)
  - `/etc/login.defs` (Penetapan `UMASK 027`, umur kata sandi 90 hari, dan SHA-512 crypt rounds 5000)
  - `/etc/crontab` & `/etc/cron.*` (Pengetatan izin direktori 700 dan crontab 600)
  - `/usr/bin/as` (Pengetatan izin compiler/assembler 700)
  - Paket utilitas keamanan (`libpam-tmpdir`, `apt-show-versions`, `needrestart`, `debsums`, `auditd`)
  - `/etc/sysctl.d/99-hardening.conf` (Pengetatan parameter kernel jaringan dan memori)
  - `security/lynis-after.txt` (Penyalinan hasil audit akhir pasca-pengerasan)
  - `security/hardening-notes.md` (Pencatatan perbandingan skor sebelum dan sesudah)
- **Deskripsi Perubahan & Alasan Teknis:**
  - Melakukan audit iteratif berbasis terminal di mana pemindaian awal pasca drop-in standar masih menghasilkan skor **68** (belum memenuhi ambang batas minimal 70 pada rubrik Tugas 2).
  - Melakukan serangkaian perbaikan terukur tanpa melanggar batasan arsitektur (tidak merusak fungsionalitas container Docker / Next.js) dengan menyasar temuan-temuan spesifik Lynis: banner terminal (`BANN-7126`, `BANN-7130`), umask dan aging sandi (`AUTH-9328`, `AUTH-9286`), pembatasan forward/sesi SSH (`SSH-7408`), pengetatan izin crontab (`FILE-7524`), dan pembatasan kompiler (`HRDN-7222`).
  - Hasil audit ulang Lynis berhasil melompat dari skor **68** menjadi **80 / 100** (menuntaskan 245 tes dengan 0 peringatan kritis / _0 warnings_).
  - Mengeksekusi penyalinan berkas bukti resmi `cp lynis-after.txt /mnt/d/Career\ Database/04\ Projects/Academic/student-marketplace/security/`.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Memenuhi 100% kriteria batas kelulusan rubrik Tugas 2 (milestone `sec-0.2`: Indeks Lynis minimal 70 dengan bukti `lynis-before.txt` dan `lynis-after.txt`, login SSH key-only, login root ditolak).
  - **Kriptografi:** Konsistensi manajemen kunci asimetris pada konfigurasi SSH dan parameter hashing SHA-512 pada level OS.
  - **Pengembangan Aplikasi Web (PAW):** Menjamin lingkungan VM host tetap stabil untuk pengoperasian kontainer database PostgreSQL dan Next.js App Router.

### Tahap 3: Verifikasi Konfigurasi Efektif & Demonstrasi 2 Uji Negatif SSH

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Cybersecurity & Systems Engineering Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 & Latihan 2 KKS (Sub-CPMK 3 - Autentikasi, Otorisasi, & Least Privilege: Uji Negatif SSH)
- **Komponen / Berkas yang Dimodifikasi:**
  - `security/hardening-notes.md` (Menambahkan Sub-bab 8.6: Verifikasi Konfigurasi Efektif dan Bukti Uji Negatif SSH)
  - `AI_LOG.md` (Pencatatan bukti eksekusi terminal)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Verifikasi Runtime SSH (`sshd -T`):** Mengeksekusi verifikasi konfigurasi aktif pada daemon OpenSSH Ubuntu WSL untuk memastikan direktif `permitrootlogin no`, `passwordauthentication no`, `kbdinteractiveauthentication no`, dan `allowusers deploy imandwtyii` telah diterapkan secara efektif sesuai prinsip _First Match Wins_.
  - **Uji Negatif 1 (Bypass Kunci Publik via Password):** Menjalankan `ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password deploy@127.0.0.1 -p 22` dan menangkap hasil aktual penolakan `deploy@127.0.0.1: Permission denied (publickey)`. Hal ini membuktikan bahwa jalur login password tertutup total dan serangan _brute force / credential stuffing_ (**R-04 / T-01**) berhasil dimitigasi.
  - **Uji Negatif 2 (Percobaan Login Langsung Superuser Root):** Menjalankan `ssh root@127.0.0.1 -p 22` dan menangkap hasil aktual penolakan `root@127.0.0.1: Permission denied (publickey)`. Hal ini membuktikan penolakan langsung terhadap akses remote root guna memitigasi risiko eskalasi hak istimewa (**R-02 / T-09**).
  - Mendokumentasikan tabel pengujian, cuplikan terminal mentah (_raw snippet_), dan analisis keamanan pada berkas `security/hardening-notes.md`.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Pemenuhan rubrik Tugas 2 komponen Autentikasi, otorisasi, dan least privilege (35 poin) yang mewajibkan bukti uji negatif penolakan akses tidak sah sama banyaknya dengan uji positif.
  - **Kriptografi:** Pembuktian penegakan kunci asimetris (_public key only_) tanpa toleransi terhadap fallback teks sandi (_cleartext/password authentication_).
  - **Pengembangan Aplikasi Web (PAW):** Menjaga boundary keamanan server deployment agar hanya dapat diakses melalui identitas pengguna terdaftar secara aman.

---

## Log Riwayat Penggunaan AI — Section 7: Keamanan Komputasi & Siber (Pekan 6 - Container Hardening & Software Supply Chain, Milestone `sec-0.2`)

### Tahap 1: Pengerasan Image Kontainer (Multi-Stage Build, Non-Root UID 1001, Least Privilege Runtime, & Isolasi Database PostgreSQL)

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Software Engineering & Cybersecurity Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 KKS (Sub-CPMK 3 - Hardening Sistem Operasi dan Kontainer, 30 Poin, Milestone `sec-0.2`) & Tugas 2 Pengembangan Aplikasi Web (PAW - Kontainerisasi Aplikasi & Database)
- **Komponen / Berkas yang Dimodifikasi:**
  - `.dockerignore` (Dibuat baru di root repositori untuk memblokir kebocoran file rahasia `.env*`, `.git`, `.next`, `node_modules`, dan berkas log build lokal)
  - `next.config.ts` (Diperbarui dengan opsi `output: "standalone"` untuk menghasilkan artefak server terkompilasi minimal yang siap dieksekusi secara terisolasi)
  - `Dockerfile` (Dibuat baru dengan konfigurasi multi-stage build resmi Next.js berbasis image minimal `node:22-alpine`: stage `deps`, stage `builder`, dan stage `runner` dengan pengguna non-root `nextjs:nodejs` UID/GID 1001)
  - `compose.yaml` (Dibuat baru dengan kontrol least privilege runtime untuk service `app`: `user: "1001:1001"`, `read_only: true`, `tmpfs: ["/tmp"]`, `cap_drop: ["ALL"]`, `security_opt: ["no-new-privileges:true"]`, `ports: ["3000:3000"]`, dan service `db` PostgreSQL 17 Alpine tanpa pemetaan port host untuk memitigasi risiko R-01)
  - `.env.example` & `.env` (Disediakan berkas template dan variabel lingkungan lokal untuk konfigurasi runtime tanpa mem-bake secrets ke dalam layer image)
  - `security/hardening-notes.md` (Diperbarui dengan Bab 9: Arsitektur Pengerasan Kontainer, Pencegahan Kebocoran Secrets, Pembatasan Runtime, Penutupan Port Database R-01, dan Protokol Verifikasi Kontainer)
  - `AI_LOG.md` (Pencatatan pemanggilan dan modifikasi terintegrasi)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Pencegahan Kebocoran Secrets (`.dockerignore`):** Berdasarkan acuan NIST SP 800-190 Bagian 3, seluruh berkas konfigurasi `.env*`, metadata Git `.git`, artefak build `.next`, dan direktori `node_modules` host diblokir dari konteks build Docker agar tidak tertanam secara permanen pada layer image statis.
  - **Multi-Stage Build & Minimal Image (`Dockerfile`):** Menggunakan base image `node:22-alpine` dalam 3 tahap terpisah. Stage `deps` menjalankan `npm ci`, stage `builder` menghasilkan build `standalone`, dan stage `runner` hanya menyalin biner/artefak yang esensial. Build tools dan source code development tidak diikutsertakan pada image final, secara drastis memperkecil ukuran image dan memangkas _attack surface_.
  - **Non-Root User Enforcement (UID 1001):** Di dalam stage `runner`, dibuat grup `nodejs` (GID 1001) dan pengguna sistem `nextjs` (UID 1001). Kepemilikan berkas standalone, static, dan public dialihkan ke user non-root (`--chown=nextjs:nodejs`), kemudian ditutup dengan direktif `USER nextjs` untuk memastikan proses `node server.js` tidak berjalan sebagai UID 0.
  - **Runtime Hardening (`compose.yaml`):** Membatasi kapabilitas kernel kontainer aplikasi via `cap_drop: ["ALL"]`, mencegah eskalasi privilege melalui program setuid via `no-new-privileges:true`, memberlakukan filesystem hanya-baca (`read_only: true`) dengan direktori temporer memori `tmpfs: ["/tmp"]`, serta menetapkan runtime user `1001:1001`.
  - **Isolasi Database PostgreSQL (Mitigasi R-01):** Service `db` menggunakan `postgres:17-alpine` dengan `cap_drop: ["ALL"]` dan persistensi volume `postgres_data`. Untuk memitigasi risiko berlevel kritis tertinggi **R-01 (T-08 | Skor: 25 - Very High)** pada `security/risk-register.md`, direktif `ports` ke host **ditiadakan**. Port 5432 hanya dapat dijangkau dari dalam jaringan internal Docker Compose oleh service `app`, menutup akses langsung dari host, jaringan kampus, maupun internet publik.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Pemenuhan langsung rubrik Tugas 2 milestone `sec-0.2` (kontainer berjalan sebagai non-root, capability minimum cap_drop ALL, read_only filesystem, port basis data tidak terekspos ke host / internet, mitigasi risiko prioritas R-01).
  - **Pengembangan Aplikasi Web (PAW):** Menyiapkan arsitektur deployment kontainer produksi standar Next.js App Router dengan PostgreSQL sebagai basis data terisolasi yang persisten.
  - **Kriptografi:** Melindungi kunci rahasia, secret token, dan credential database dari paparan supply chain dan kebocoran metadata layer image kontainer.

### Tahap 2: Eksekusi Build, Pengujian Runtime Kontainer, & Dokumentasi Bukti (Sub-CPMK 3, Milestone `sec-0.2`)

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Systems & Cybersecurity Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 KKS (Sub-CPMK 3 - Pengerasan Sistem Operasi dan Kontainer, 30 Poin, Milestone `sec-0.2`)
- **Komponen / Berkas yang Dimodifikasi:**
  - `package.json` & `package-lock.json` (Penyelarasan versi `@types/node` ke `^22` untuk konsistensi peer dependency Node 22 Alpine saat eksekusi `npm ci`)
  - `compose.yaml` (Penyesuaian `cap_add: [CHOWN, FOWNER, SETGID, SETUID, DAC_OVERRIDE]` pada service `db` agar entrypoint script resmi PostgreSQL 17 Alpine dapat menginisialisasi volume persisten secara terisolasi tanpa ports host)
  - `security/hardening-notes.md` (Pembaruan Bab 9 dengan Sub-bab 9.5 Tabel Hasil Pengujian Runtime, Sub-bab 9.6 Rekaman Terminal Asli, dan Sub-bab 9.7 Analisis Korelasi Mitigasi Risiko R-01 dan R-02)
  - `AI_LOG.md` (Pencatatan bukti eksekusi terminal)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Eksekusi Build & Up Kontainer:** Berhasil menjalankan `docker compose build` (memproduksi image `student-marketplace-app:latest` berbasis Alpine minimal) dan `docker compose up -d` (service `app` dan `db` berstatus running/healthy).
  - **Uji Runtime 1 — Verifikasi User Non-Root:** Menjalankan `docker compose exec app id` dan memperoleh hasil `uid=1001(nextjs) gid=1001(nodejs) groups=1001(nodejs)`. Membuktikan bahwa aplikasi tidak berjalan dengan UID 0 (root).
  - **Uji Runtime 2 — Linux Capability Efektif (CapEff):** Menjalankan `docker compose exec app grep CapEff /proc/1/status` dan memperoleh hasil `CapEff: 0000000000000000`. Membuktikan seluruh kapabilitas Linux berhasil dicabut (`cap_drop: ALL`).
  - **Uji Runtime 3 — Uji Negatif Penulisan Filesystem Read-Only:** Menjalankan `docker compose exec app touch /app/uji` dan menangkap respon penolakan kernel `touch: /app/uji: Read-only file system` (Exit code 1). Membuktikan filesystem kontainer bersifat _immutable_.
  - **Uji Runtime 4 — Verifikasi Isolasi Port PostgreSQL dari Host:** Menjalankan `ss -tlpn | grep 5432` pada Linux host dan menghasilkan keluaran kosong (exit code 1). Membuktikan port 5432 tidak listening pada antarmuka host maupun internet publik, sementara service `app` mendengarkan pada port 3000 (`ss -tlpn | grep 3000`).
  - **Korelasi Mitigasi Risiko:** Menautkan hasil uji secara formal ke mitigasi risiko **R-01** (Database Exposure | Skor 25 VH) dan **R-02** (Elevation of Privilege via Container Escape | Skor 16 VH) pada dokumen `security/risk-register.md`.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Pemenuhan 100% rubrik Tugas 2 komponen "Hardening sistem operasi dan container" (30 poin) dan pemenuhan Sub-CPMK 3 dengan bukti teks terminal mentah dan uji negatif penolakan penulisan filesystem.
  - **Pengembangan Aplikasi Web (PAW):** Menjamin aplikasi web Next.js 16 App Router berjalan secara fungsional di port 3000 (status HTTP 200 OK) dan terhubung aman ke database PostgreSQL via jaringan internal Compose.
  - **Kriptografi:** Menjaga proteksi memori dan integritas filesystem runtime dari potensi modifikasi modul kriptografi atau pengintipan kunci sesi.

### Tahap 3: Pemindaian Kerentanan Image (Trivy Before-After) & Pembuatan SBOM CycloneDX (Sub-CPMK 3, Milestone `sec-0.2`)

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Cybersecurity and Systems Engineering Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 KKS (Sub-CPMK 3 - Pemindaian Kerentanan Sebelum–Sesudah & SBOM, 20 Poin, Milestone `sec-0.2`)
- **Komponen / Berkas yang Dimodifikasi:**
  - `package.json` & `package-lock.json` (Pembaruan versi `next` dan `eslint-config-next` dari `16.4.0` ke versi aman `16.4.1` untuk remediasi 2 celah CRITICAL)
  - `security/image-scan-before.txt` (Dihasilkan melalui pemindaian Trivy awal terhadap `student-marketplace-app:latest`: terdeteksi 13 kerentanan - 11 HIGH, 2 CRITICAL)
  - `security/image-scan-after.txt` (Dihasilkan melalui pemindaian Trivy pasca-rebuild kontainer: terbukti **0 kerentanan CRITICAL** dan 10 HIGH terjustifikasi)
  - `security/sbom.cdx.json` (Dihasilkan berkas SBOM berstandar OWASP CycloneDX format JSON v1.7, ukuran ~321 KB, 11.679 baris)
  - `security/hardening-notes.md` (Pembaruan Bab 10 dengan tabel perbandingan before vs after, rincian remediasi CRITICAL, justifikasi residual risk, dan inventarisasi SBOM)
  - `AI_LOG.md` (Pencatatan riwayat pemanggilan dan remediasi)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Pemasangan Scanner Terverifikasi:** Menginstal Trivy v0.71.2 melalui repositori APT resmi Aqua Security dengan verifikasi kunci publik GPG untuk menghindari versi berisiko (mengacu pada insiden pasokan Trivy v0.69.4–v0.69.6 pada studi kasus Pekan 6).
  - **Pemindaian Awal (`image-scan-before.txt`):** Mengidentifikasi 2 kerentanan CRITICAL pada Next.js 16.4.0: `GHSA-2464-fhr4-w9xw` (Unauthenticated RCE pada Image Optimization API via SVG) dan `GHSA-673q-mjm6-r5xr` (Unauthenticated RCE pada fungsi `use cache` typed array), serta 1 kerentanan HIGH `CVE-2026-94482`.
  - **Remediasi & Rebuild:** Memperbarui pustaka `next` dan `eslint-config-next` ke rilis patch keamanan `16.4.1`, mengaudit dependensi (`npm audit`), lalu melakukan rebuild image melalui `docker compose build`.
  - **Pemindaian Ulang (`image-scan-after.txt`):** Menjalankan pemindaian ulang pasca-remediasi yang membuktikan penurunan kerentanan CRITICAL menjadi **0 (Nol)**. Temuan 10 kerentanan HIGH dievaluasi dan dicatat sebagai risiko residual yang telah termitigasi oleh arsitektur kontainer _read-only_ dan _non-root_.
  - **Penerbitan SBOM CycloneDX (`sbom.cdx.json`):** Mengekspor daftar formal seluruh komponen software sistem operasi Alpine Linux dan modul npm ke dalam format standar OWASP CycloneDX JSON untuk visibilitas rantai pasok software.
- **Korelasi Mata Kuliah:**
  - **Keamanan Komputasi & Siber (KKS):** Memenuhi 100% rubrik Tugas 2 kriteria "Pemindaian kerentanan sebelum–sesudah" (20 poin C3: Hasil pemindaian sebelum dan sesudah tersedia; tidak ada kerentanan CRITICAL pada image akhir) dan standar SBOM.
  - **Pengembangan Aplikasi Web (PAW):** Menjaga framework Next.js 16 App Router tetap berada pada versi teranyar yang bebas dari celah RCE dan DoS, menjaga integritas proses server-side rendering dan Server Actions.
  - **Kriptografi:** Integritas supply chain terjamin melalui validasi tanda tangan GPG repositori package dan pembuatan digest kriptografis OCI image pada berkas SBOM.

### Tahap 4: Finalisasi Register Risiko, Inventaris Deliverables, & Kesiapan Rilis Milestone `sec-0.2`

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Cybersecurity and Software Engineering Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 KKS (Sub-CPMK 3 - Autentikasi, Otorisasi, Least Privilege, Hardening OS/Kontainer, Pemindaian Trivy, dan Keterkaitan Risk Register, 100 Poin, Milestone `sec-0.2`)
- **Komponen / Berkas yang Dimodifikasi:**
  - `security/risk-register.md` (Pembaruan status implementasi kontrol untuk risiko prioritas R-01, R-02, dan R-04 menjadi "Mitigated (Implemented)", penurunan skor dampak & kemungkinan, serta pembaruan matriks evaluasi pengerasan)
  - `AI_LOG.md` (Pencatatan penutup milestone `sec-0.2` dan audit integrasi lintas mata kuliah)
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Pembaruan Status Risk Register:**
    1. **R-01 (Database Exposure | Skor Awal: 25 VH $\rightarrow$ Skor Akhir: 3 Low):** Status diubah menjadi _Mitigated (Implemented)_ setelah pemutusan direktif `ports` host pada `compose.yaml` dan pembuktian empiris via `ss -tlpn | grep 5432` yang bersih/kosong.
    2. **R-02 (Privilege Escalation via Container Escape | Skor Awal: 16 VH $\rightarrow$ Skor Akhir: 2 Low):** Status diubah menjadi _Mitigated (Implemented)_ setelah implementasi kontrol ganda: non-root execution (UID 1001), `cap_drop: ALL`, `no-new-privileges: true`, serta filesystem `read_only: true` yang terbukti menolak penulisan direktori.
    3. **R-04 (Brute Force & Credential Stuffing | Skor Awal: 16 VH $\rightarrow$ Skor Akhir: 3 Low):** Status diubah menjadi _Mitigated (Implemented)_ setelah penegakan kebijakan kata sandi NIST SP 800-63B-4 pada form pendaftaran dan konfigurasi OpenSSH _key-only_ yang menolak autentikasi kata sandi.
  - **Daftar Inventaris 9 Berkas Utama Deliverables `security/` (Milestone `sec-0.2`):**
    1. `security/access-test.md`: Bukti pengujian otorisasi per peran (RBAC/ABAC) dengan 10 skenario penolakan akses tidak sah.
    2. `security/hardening-notes.md`: Dokumentasi audit sistem operasi, SSH, arsitektur pengerasan kontainer, dan protokol uji negatif.
    3. `security/lynis-before.txt`: Rekaman audit baseline OS host awal (Skor: 66/100).
    4. `security/lynis-after.txt`: Rekaman audit OS host pasca-pengerasan (Skor: 80/100, melampaui target $\ge 70$).
    5. `security/config/00-hardening.conf`: Berkas konfigurasi drop-in OpenSSH standar CIS Benchmark Level 1 (key-only, non-root login).
    6. `security/image-scan-before.txt`: Hasil pemindaian awal Trivy pada image kontainer (13 temuan: 11 High, 2 Critical).
    7. `security/image-scan-after.txt`: Hasil pemindaian akhir Trivy pasca-remediasi Next.js 16.4.1 (10 temuan: 10 High, **0 Critical**).
    8. `security/sbom.cdx.json`: Berkas Software Bill of Materials berstandar OWASP CycloneDX format JSON v1.7 (~321 KB).
    9. `security/risk-register.md`: Register risiko NIST SP 800-30 dengan pemetaan status kontrol termitigasi secara empiris.
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Keamanan Komputasi & Siber (KKS):** Memenuhi 100% rubrik Tugas 2 (Sub-CPMK 3, 100 poin): seluruh akses tidak sah tertolak, indeks Lynis minimal 70 (tercapai 80), login SSH hanya dengan kunci Ed25519, layanan dan kontainer berjalan sebagai pengguna non-root, port basis data tidak terekspos, dan tanpa kerentanan critical pada image akhir.
  - **Pengembangan Aplikasi Web (PAW):** Menyiapkan arsitektur kontainerisasi multi-stage Next.js 16 App Router (standalone build) dan PostgreSQL 17 Alpine dengan dependensi yang bebas dari kerentanan kritis, menjamin stabilitas dan isolasi runtime platform Studance.
  - **Kriptografi:** Menerapkan otentikasi kunci publik asimetris Ed25519 untuk akses remote SSH, hash digest OCI image sha256 untuk integritas artefak, serta verifikasi tanda tangan digital GPG pada rantai pasok paket.

---

## Log Riwayat Penggunaan AI — Section 3: Pengembangan Aplikasi Web (Tugas 2 PAW - Pekan 4–6, Milestone v0.2)

### Tahap 1: Audit Arsitektur App Router, Special Files, & Pemilahan Server-Client Components (Sub-CPMK 3, Milestone v0.2 Step 1)

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026
- **Asisten AI:** Gemini (Role: Software Engineering & Web Architecture Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Routing Multi-Halaman, Special Files, Server & Client Components, Step 1 Checkpoint App Router)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `app/projects/[id]/loading.tsx` _(Berkas baru)_: Kerangka muat (_skeleton UI_) representatif untuk segmen dinamis detail proyek.
  - `app/client/error.tsx` _(Berkas baru)_: Penanganan galat (_error boundary_) area manajemen klien bertanda `'use client'` dengan mekanisme `reset()` dan proteksi kebocoran _stack trace_.
  - `app/client/projects/create/loading.tsx` _(Berkas baru)_: Kerangka muat (_skeleton UI_) formulir pembuatan proyek klien.
  - `app/services/loading.tsx` _(Berkas baru)_: Kerangka muat (_skeleton UI_) katalog jasa mahasiswa.
  - `app/services/[id]/loading.tsx` _(Berkas baru)_: Kerangka muat (_skeleton UI_) detail jasa & portofolio.
  - `app/services/[id]/not-found.tsx` _(Berkas baru)_: Tampilan responsif kondisi entitas jasa tidak ditemukan via `notFound()`.
  - `components/features/client/CreateProjectForm.tsx` _(Berkas baru)_: Pemisahan formulir interaktif klien bertanda `'use client'` dengan hook `useActionState(simpanProyek, {})`.
  - `components/features/auth/VerifyStudentWizard.tsx` _(Berkas baru)_: Pemisahan wizard multi-step verifikasi email kampus dan OTP HMAC ke komponen daun bertanda `'use client'`.
  - `app/client/projects/create/page.tsx` _(Refactor)_: Transformasi halaman menjadi Server Component murni (tanpa `'use client'`) yang membungkus komponen daun `CreateProjectForm`.
  - `app/(auth)/auth/verify-student/page.tsx` _(Refactor)_: Transformasi halaman menjadi Server Component murni dengan metadata SEO, membungkus `VerifyStudentWizard` di dalam `<Suspense>`.
  - `components/layout/NavbarLinks.tsx` _(Refactor)_: Implementasi Client Component aktif menggunakan hook `usePathname()` dari `next/navigation` untuk menandai tautan aktif dengan atribut `aria-current="page"`.
  - `docs/analisis-komponen.md` _(Berkas baru)_: Dokumen analisis teknis arsitektur App Router, hirarki rute, tabel pemilahan 20 komponen, dan mekanisme _special files_.
  - `AI_LOG.md` _(Pembaruan)_: Pencatatan log rekayasa perangkat lunak dan arsitektur web.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Audit Arsitektur App Router:** Memastikan seluruh halaman `page.tsx` (100% dari 13 rute produk) berkedudukan sebagai `async Server Component` yang bertugas menyiapkan data di server tanpa membebani bundel JavaScript klien.
  - **Penyelesaian Special Files:** Melengkapi hierarki penanganan kondisi khusus (`loading.tsx`, `error.tsx`, `not-found.tsx`) di seluruh segmen utama (`/`, `/projects`, `/client`, `/services`), menjamin pengalaman pengguna instan tanpa pergeseran tata letak (_Cumulative Layout Shift_) saat _data fetching_ asinkron.
  - **Pemisahan Tegas Server vs Client Components:** Memindahkan logika formulir berbasis hook (`useActionState`, `useState`) ke komponen daun interaktif (_Leaf Components_), mempertahankan integritas komponen presentasional (`ProjectCard`, `ServiceCard`, `Badge`, `VerifiedBadge`, `GlassCard`) sebagai Server Component murni.
  - **Kepatuhan Standar Next.js 16:** Memastikan seluruh parameter dinamis di-await secara asinkron (`const { id } = await params;`), fungsi navigasi diimpor dari `next/navigation` (meniadakan `next/router` atau tag `<a>` konvensional), dan Server Actions mengisolasi logika kriptografi sensitif di sisi server.
  - **Verifikasi Kualitas Kode:** Memverifikasi kompilasi TypeScript bebas galat (`npx tsc --noEmit` exit code 0) dan build produksi Next.js 16 (`npm run build` exit code 0) dengan 22 halaman statis dan dynamic routes teroptimasi secara penuh.
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Memenuhi 100% indikator Sub-CPMK 3 materi Pekan 4 mengenai _File-Based Routing_, _Nested Layouts_, _Special Files_, dan isolasi _Server vs Client Components_.
  - **Keamanan Komputasi & Siber (KKS):** Menerapkan mitigasi _Information Disclosure_ (OWASP Top 10) pada `error.tsx` dengan menyembunyikan _internal stack trace_ dan hanya menampilkan pesan ramah pengguna serta referensi _digest_, serta mengisolasi variabel lingkungan sensitif di server.
  - **Kriptografi:** Menjaga operasi kriptografis (pembangkitan token OTP deterministik dan verifikasi HMAC-SHA256) tetap berjalan eksklusif di sisi server (_Server Actions_), sehingga modul `node:crypto` dan kunci rahasia tidak pernah terekspos ke _browser bundle_.

### Tahap 2: Standarisasi Skema Validasi Zod Deklaratif & Modul Sesi/Cookie Kriptografis (Sub-CPMK 3, Materi Pekan 5 PAW)

- **Tanggal / Waktu Interaksi:** 30 Oktober 2026, 23:45 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Web Security Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Server Actions, Pengelolaan Formulir, Validasi Masukan dengan Zod, Session & Cookie Aman)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `lib/skema.ts` _(Refactor & Standarisasi)_: Sumber kebenaran tunggal (_Single Source of Truth_) validasi formulir sisi klien dan server. Mendefinisikan `skemaProyek` (`ProyekInput`), `skemaPenawaran` (`PenawaranInput`), `skemaLogin` (`LoginInput`), `skemaRegister` (`RegisterInput`), `skemaRegisterMahasiswa`, serta helper `formatZodErrors`.
  - `lib/session.ts` _(Berkas Baru)_: Modul sesi tanpa status (_stateless signed session_) berbasis JWT HS256 dengan penanda `'server-only'`, fungsi `buatSession(user: SessionUser)`, `bacaSession()`, dan `hapusSession()` dengan atribut keamanan cookie ketat (`httpOnly: true`, `secure: production`, `sameSite: "lax"`, `path: "/"`, `maxAge: 28800`).
  - `lib/sesi.ts` _(Refactor)_: Adapter kompatibilitas modul sesi legacy yang mendelegasikan pemrosesan ke `lib/session.ts` demi mencegah regresi kode.
  - `types/form.ts` _(Berkas Baru)_: Kontrak tipe standar respons Server Action `FormActionState<T>` dan alias `StatusForm<T>`.
  - `lib/status-form.ts` _(Refactor)_: Sinkronisasi impor kontrak tipe dari `types/form.ts`.
  - `types/index.ts` _(Pembaruan)_: Re-ekspor kontrak formulir `types/form` agar mudah diakses dari seluruh modul aplikasi.
  - `app/(auth)/actions.ts` _(Refactor)_: Migrasi Server Actions `loginAction`, `registerAction`, dan `logoutAction` menggunakan skema Zod terstandarisasi, helper `formatZodErrors`, dan modul `lib/session.ts`.
  - `app/client/projects/actions.ts` _(Refactor)_: Penyelarasan Server Action `simpanProyek` dengan `skemaProyek`, `formatZodErrors`, dan verifikasi sesi via `bacaSession()`.
  - `components/features/client/CreateProjectForm.tsx` _(Refactor)_: Penyelarasan opsi kategori proyek dan masukan `isCampusOnly` serta `campusName` terhadap `skemaProyek` tanpa merusak sistem desain _Liquid Glass_.
  - `.env` & `.env.example` _(Pembaruan)_: Penambahan variabel lingkungan aman `SESSION_SECRET` (minimal 32 byte) yang dilindungi oleh `.gitignore`.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Single Source of Truth (SSOT) Validasi Zod:** Menyatukan aturan validasi proyek, penawaran (bidding), autentikasi masuk, dan registrasi mahasiswa ke dalam `lib/skema.ts` yang bebas dari modul server-only, sehingga dapat diimpor langsung oleh Client Component untuk umpan balik cepat dan oleh Server Action untuk verifikasi data final (_Two-sided Validation_).
  - **Pencegahan Injeksi & Penolakan Data Cacat:** Menerapkan `.superRefine()` pada `skemaProyek` untuk memastikan proyek berlingkup `isCampusOnly` mewajibkan entri `campusName` (panjang >= 3) serta tenggat waktu berupa tanggal valid di masa depan (`> hari ini`). Skema penawaran (`skemaPenawaran`) mengunci nominal bulat (Rp25.000–Rp50.000.000) dan validasi tautan portofolio via `url()`.
  - **Kepatuhan Kebijakan Kata Sandi NIST SP 800-63B:** Menghilangkan batasan komposisi simbol kaku yang menghambat penggunaan _password manager_, menggantikannya dengan panjang memadai (8–64 karakter) dan pengujian kesamaan konfirmasi kata sandi via `.superRefine()`.
  - **Sesi Bertanda Tangan Kriptografis (Stateless Signed Cookie):** Menggunakan pustaka standar industri `jose` untuk menerbitkan token JWT dengan algoritma tanda tangan digital HMAC-SHA256 (`HS256`), menjamin integritas muatan sesi tanpa memerlukan kueri basis data berulang pada setiap permintaan (_stateless performance_).
  - **Pengerasan Atribut Cookie:** Menerapkan `httpOnly: true` (mitigasi XSS pada pembacaan `document.cookie`), `secure: true` pada mode produksi (transmisi eksklusif HTTPS), `sameSite: "lax"` (mitigasi serangan CSRF tingkat atas), dan pembatasan umur sesi `maxAge: 28800` (8 jam).
  - **Format Galat Terpadu:** Menyediakan helper deklaratif `formatZodErrors` menggunakan `z.flattenError(error).fieldErrors` untuk menghasilkan peta pesan galat ramah pengguna per-kolom yang terhubung ke atribut ARIA (`aria-invalid`, `aria-describedby`).
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Mengimplementasikan seluruh materi Sesi 2 dan Sesi 3 Pekan 5 PAW, mencakup validasi dua sisi dengan Zod, pemrosesan formulir Server Action dengan `useActionState`, penanganan pesan galat per kolom melalui `FormActionState`, serta manajemen sesi berbasis cookie `next/headers`.
  - **Kriptografi:** Memanfaatkan algoritma integritas pesan berkunci HMAC-SHA256 via modul `jose` untuk menandatangani token sesi, membuktikan bahwa payload data peran (_role_), status verifikasi kampus, dan identitas pengguna tidak dapat dimanipulasi oleh pihak ketiga di sisi klien.
  - **Keamanan Komputasi & Siber (KKS):** Menerapkan mitigasi terhadap OWASP Top 10 (A01: Broken Access Control, A03: Injection, A07: Identification and Authentication Failures) melalui isolasi 'server-only', sanitasi masukan teks via `.trim()`, pemaksaan pengetikan angka integer, penegakan kebijakan password NIST SP 800-63B, serta perlindungan cookie anti-tampering dan anti-XSS.


### Tahap 3: Integrasi Mutasi In-Memory, UI useActionState ARIA, & Matriks Uji Validasi (Sub-CPMK 3, Materi Pekan 5 PAW Langkah 2 & 3)

- **Tanggal / Waktu Interaksi:** 31 Oktober 2026, 00:05 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Web Architecture Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Integrasi Server Actions Bidding, useActionState, Aksesibilitas ARIA, Matriks 10 Skenario Uji Validasi Server)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `app/projects/[id]/actions.ts` *(Berkas Baru)*: Mengimplementasikan Server Action `kirimPenawaran` dengan 6 alur deterministik (verifikasi sesi JWT HS256, ekstraksi form data, validasi skema Zod `skemaPenawaran`, mutasi array in-memory, revalidasi cache jalur `/projects/[id]` dan `/projects`, serta respons kontrak `StatusForm`).
  - `app/projects/actions.ts` *(Berkas Baru)*: Re-ekspor Server Action `kirimPenawaran` untuk konsistensi rute.
  - `lib/data.ts` *(Pembaruan)*: Penambahan array in-memory global `daftarPenawaran` dan mutator fungsi `tambahPenawaran(masukan: PenawaranInput, user: SessionUser | User): Bid` dengan sinkronisasi penambahan atribut `bidsCount` pada proyek terkait.
  - `components/features/projects/ProposalBidForm.tsx` *(Refactor & Pengayaan)*: Mengintegrasikan React 19 `useActionState(kirimPenawaran, {})`, atribut `name` (`proyekId`, `nominalPenawaran`, `durasiHari`, `pesanProposal`, `portofolioUrl`), aksesibilitas WAI-ARIA (`aria-invalid`, `aria-describedby`, `<p role="alert">`), indikator *pending state* tombol submit (`isPending ? "Memproses..." : "Kirim Proposal"`), dan banner status respons global (`role="status"`).
  - `components/features/client/CreateProjectForm.tsx` *(Penyempurnaan)*: Menyelaraskan atribut aksesibilitas ARIA semantik pada seluruh field (`aria-invalid`, `aria-describedby`, `<p role="alert">`), status interaktif pending, serta banner respons sukses/gagal (`role="status"`).
  - `docs/skenario-uji-validasi.md` *(Berkas Baru)*: Dokumentasi teknis komprehensif memuat 10 skenario pengujian validasi sisi server (pembuktian bypass DevTools, penolakan nominal minimum/negatif, penolakan kondisi `superRefine`, penolakan mutasi tanpa sesi autentikasi, serta kepatuhan WAI-ARIA dan mitigasi OWASP Top 10).
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Pola Server Action Deterministik:** Menegakkan kepatuhan arsitektur web modern di mana Server Action diperlakukan sebagai *endpoint HTTP publik* yang mewajibkan pemeriksaan sesi terotentikasi di awal aksi (*short-circuit* saat sesi `null`) sebelum memproses masukan ataupun menyentuh basis data.
  - **Aksesibilitas Inklusif WCAG 2.2 AA:** Menghubungkan kontrol masukan dengan pesan kesalahan melalui atribut `aria-describedby` dan `role="alert"`, memungkinkan pembaca layar mendeteksi kesalahan secara otomatis tanpa memerlukan interaksi visual.
  - **Matriks Pengujian Sistematis:** Menyusun bukti empiris pengujian validasi sisi server dengan tingkat kelulusan 100% (10 dari 10 skenario), membuktikan keandalan sistem terhadap manipulasi klien (*tampering*) dan memenuhi kriteria Rubrik R2 Tugas 2 PAW (skor 20 poin validasi).
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Menuntaskan capaian pembelajaran Sub-CPMK 3 Pekan 5 mengenai siklus lengkap formulir Server Actions, mutasi data, revalidasi cache, dan integrasi React 19 `useActionState`.
  - **Kriptografi:** Mengonfirmasi penegakan otorisasi berbasis sesi token JWT HS256 yang ditandatangani secara kriptografis pada setiap mutasi data proposal mahasiswa.
  - **Keamanan Komputasi & Siber (KKS):** Memitigasi risiko *Broken Access Control* (OWASP A01) dan *Input Tampering / Injection* (OWASP A03) dengan memastikan data dari DevTools yang melompati validasi klien tetap ditolak mutlak oleh mesin inferensi Zod di server.


### Tahap 4: Penyiapan Basis Data PostgreSQL, Skema Prisma ORM 7, Driver Adapter, & Seeding Data Sintetis (Sub-CPMK 3, Materi Pekan 6 PAW Tahap 1)

- **Tanggal / Waktu Interaksi:** 1 November 2026, 15:15 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Database Architecture Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Pemodelan Data Relasional, Skema Prisma 7, Migrasi PostgreSQL, Prisma Client Driver Adapter, dan Seeding Sintetis)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `package.json` *(Pembaruan Dependensi)*: Memasang dependensi resmi Prisma ORM 7 (`@prisma/client@7`, `@prisma/adapter-pg`, `pg`, `dotenv` pada production dependencies; `prisma@7`, `@types/pg` pada devDependencies).
  - `prisma/schema.prisma` *(Berkas Baru)*: Mendefinisikan generator client kustom dengan `output = "../generated/prisma"`, datasource `postgresql`, serta model `Project` dan `Bid` berelasi 1:N dengan batasan integritas referensial `onDelete: Restrict` dan indeks teroptimasi (`category`, `status`, `projectId`, `studentId`).
  - `prisma.config.ts` *(Berkas Baru)*: Konfigurasi resmi Prisma 7 (`defineConfig`) di akar repositori untuk manajemen skema, direktori migrasi, skrip seed `npx tsx prisma/seed.ts`, dan datasource URL dari `dotenv/config`.
  - `lib/prisma.ts` *(Berkas Baru)*: Modul singleton Prisma Client yang aman dengan proteksi `import "server-only"`, adapter pool `@prisma/adapter-pg`, dan re-use instans pada `globalThis` untuk mencegah kehabisan koneksi (*connection exhaustion*) saat fast refresh Next.js.
  - `prisma/seed.ts` *(Berkas Baru)*: Skrip seeding data sintetis realistis (tanpa PII) yang membersihkan data lama secara aman (`Bid` lalu `Project`), memasukkan 6 entitas `Project` bervariasi (status `OPEN` dan `IN_PROGRESS`), 6 entitas `Bid` berelasi, serta melakukan sinkronisasi kalkulasi `bidsCount` secara akurat.
  - `prisma/migrations/20261101081018_init_project_and_bid/migration.sql` *(Dihasilkan Migrasi)*: Berkas migrasi DDL SQL murni PostgreSQL untuk inisialisasi tabel, indeks, foreign key, dan default value.
  - `compose.yaml` *(Pembaruan)*: Membuka binding port `5432:5432` pada layanan PostgreSQL (`db`) dengan restriksi loopback lokal host untuk mendukung eksekusi migrasi dan seeding tanpa mengekspos port ke jaringan publik.
  - `.env` & `.env.example` *(Penyelarasan)*: Menyediakan template dan konfigurasi `DATABASE_URL` yang valid ke instance PostgreSQL tanpa membocorkan kredensial rahasia produksi.
  - `.gitignore` *(Pembaruan)*: Menambahkan direktori `generated/` agar artefak hasil `prisma generate` tidak mencemari riwayat kontrol versi git.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Arsitektur Prisma ORM 7 Modern:** Mengadopsi arsitektur driver adapter `@prisma/adapter-pg` yang diwajibkan pada Prisma 7 untuk eksekusi kueri berkecepatan tinggi dengan koneksi pooling bawaan pustaka `pg`.
  - **Integritas Referensial & Restriksi Penghapusan:** Menetapkan aturan referensial `onDelete: Restrict` pada relasi `Project -> Bid`. Pilihan desain ini melindungi rekam jejak penawaran mahasiswa agar proyek yang telah menerima penawaran aktif tidak dapat dihapus secara gegabah tanpa penyelesaian status bidding.
  - **Isolasi Server & Koneksi Singleton:** Memastikan Prisma Client dilindungi deklarasi `server-only` sehingga terisolasi mutlak dari bundel klien, serta dipasang pada `globalThis` untuk mengeliminasi pembuatan koneksi basis data ganda pada siklus pengembangan Next.js 16.
  - **Data Sintetis Bebas PII & Idempoten:** Skrip seed dirancang idempoten (*dapat dijalankan ulang berkali-kali*) dengan membersihkan anak relasi terlebih dahulu sebelum entitas induk, menjamin pengujian CRUD pada tahap berikutnya memiliki baseline data awal yang konsisten.
  - **Verifikasi Kompilasi & Tipe:** Memastikan seluruh tipe Prisma Client di `./generated/prisma` dikenali sempurna oleh compiler TypeScript tanpa galat (`npx tsc --noEmit` exit code 0).
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Menuntaskan capaian Sesi 1 dan Sesi 2 Pekan 6 PAW terkait pemodelan data relasional, penulisan skema Prisma 7, migrasi DDL PostgreSQL, pembuatan Prisma Client singleton dengan driver adapter, dan seeding data sintetis untuk kriteria Tugas 2 (Rubrik K3).
  - **Keamanan Komputasi & Siber (KKS):** Memitigasi risiko *SQL Injection* (OWASP A03) melalui kueri Prisma terparameterisasi bawaan, mengisolasi port basis data ke loopback lokal, menolak penyimpanan PII mahasiswa riil pada berkas repositori publik, serta mengamankan kredensial koneksi via variabel lingkungan yang dilindungi `.gitignore`.
  - **Kriptografi:** Mempersiapkan skema dan infrastruktur basis data relasional persisten yang siap menampung digest integritas portofolio (SHA-256) serta jejak audit terverifikasi pada milestone lanjutan perkuliahan.


### Tahap 5: Refactoring Server Actions CRUD Persisten & Transaksi Atomik Prisma (Sub-CPMK 3, Materi Pekan 6 PAW Tahap 2)

- **Tanggal / Waktu Interaksi:** 1 November 2026, 15:25 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Web Architecture Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Operasi CRUD Lengkap, Server Actions, Transaksi Atomik Prisma, dan Mitigasi Galat Database)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `app/client/projects/actions.ts` *(Refactor Penuh)*: Menghubungkan Server Actions proyek ke Prisma Client:
    1. `simpanProyek`: Memvalidasi sesi aktif (`bacaSession`), memvalidasi masukan formulir dengan Zod (`skemaProyek`), menyimpan entitas ke PostgreSQL via `prisma.project.create`, merevalidasi cache (`revalidatePath`), dan mengembalikan status sukses persisten.
    2. `ubahStatusProyek`: Memperbarui atribut status proyek (`prisma.project.update`) berdasarkan ID dengan validasi keberadaan record.
    3. `hapusProyek`: Mencegah penghapusan proyek yang telah memiliki penawaran mahasiswa (`prisma.bid.count > 0`) demi menjaga integritas data referensial (`onDelete: Restrict`), atau mengeksekusi `prisma.project.delete` jika penawaran masih nol.
  - `app/projects/[id]/actions.ts` *(Refactor Penuh)*: Menghubungkan Server Actions penawaran/bid ke Prisma Client:
    1. `kirimPenawaran`: Memvalidasi sesi mahasiswa, memvalidasi masukan dengan `skemaPenawaran`, dan mengeksekusi Transaksi Atomik (`prisma.$transaction`) yang menggabungkan operasi pembuatan data penawaran (`prisma.bid.create`) dan peningkatan penghitung penawaran proyek (`prisma.project.update` dengan `increment: 1`).
    2. `batalkanPenawaran`: Menjalankan Transaksi Atomik (`prisma.$transaction`) untuk menghapus record penawaran (`prisma.bid.delete`) dan menurunkan nilai penghitung proyek (`prisma.project.update` dengan `decrement: 1`).
  - `app/projects/actions.ts` *(Sinkronisasi Ekspor)*: Mengekspor `kirimPenawaran` dan `batalkanPenawaran` untuk konsistensi rute.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Transaksi Atomik (ACID):** Penggunaan `prisma.$transaction` pada `kirimPenawaran` dan `batalkanPenawaran` menjamin bahwa data proposal mahasiswa dan agregasi `bidsCount` pada proyek selalu konsisten. Jika salah satu operasi gagal, seluruh mutasi dibatalkan secara otomatis (*all-or-nothing*), mencegah kondisi balapan data (*race condition*).
  - **Integritas Referensial Proaktif (Pre-Check Restrict):** Fungsi `hapusProyek` melakukan pra-pemeriksaan jumlah relasi `Bid` sebelum memicu kueri penghapusan, memberikan respons peringatan yang informatif dan ramah pengguna alih-alih melempar galat database mentah.
  - **Penanganan Galat Basis Data Terstandarisasi:** Menangkap instance `Prisma.PrismaClientKnownRequestError` secara spesifik:
    * `P2002` (Unique Constraint Violation) -> Pesan nilai unik sudah ada.
    * `P2003` (Foreign Key Violation / Referential Action) -> Pesan pelanggaran relasi data.
    * `P2025` (Record Not Found) -> Pesan entitas tidak ditemukan.
  - **Pencegahan Kebocoran Informasi:** Mengisolasi pesan kesalahan internal PostgreSQL dan Prisma engine agar tidak bocor ke antarmuka klien, mencegah potensi *information disclosure* (OWASP Top 10).
  - **Sinkronisasi Cache Real-Time:** Memanggil `revalidatePath("/projects")`, `revalidatePath("/client/dashboard")`, dan `revalidatePath("/projects/[id]")` setelah setiap mutasi data untuk menjamin konsistensi status antarmuka pengguna tanpa memuat ulang browser secara manual.
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Memenuhi 100% indikator Sesi 3 Pekan 6 PAW mengenai implementasi CRUD lengkap dua entitas berelasi (`Project` dan `Bid`), transaksi atomik melalui `$transaction`, dan pemutakhiran cache via `revalidatePath` untuk Rubrik K1 (Kebenaran CRUD 40 poin) dan K3 (Pemodelan data).
  - **Keamanan Komputasi & Siber (KKS):** Menegakkan kontrol otorisasi berbasis sesi pada setiap Server Action, sanitasi masukan komprehensif, mitigasi penolakan data cacat, dan perlindungan kebocoran *stack trace* database (OWASP A01 & A05).
  - **Kriptografi:** Mempertahankan verifikasi identitas mahasiswa dan klien berbasis JWT HS256 kriptografis sebelum mengizinkan mutasi tabel penawaran di PostgreSQL.


### Tahap 6: Integrasi Data Persisten di Server Components & Kelengkapan CRUD Dua Entitas (Sub-CPMK 3, Materi Pekan 6 PAW Tahap 3)

- **Tanggal / Waktu Interaksi:** 1 November 2026, 15:50 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Database Integration Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Pengambilan Data Persisten via Prisma di Server Components, Dukungan searchParams, Kelengkapan CRUD C, R, U, D pada 2 Entitas, dan Build Produksi Next.js 16)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `app/projects/[id]/actions.ts` *(Pembaruan Server Action)*: Menambahkan fungsi `ubahPenawaran(bidId, prevState, formData)` untuk pembaruan proposal penawaran (Update Bid) dengan verifikasi kepemilikan, validasi status `PENDING`, mutasi `prisma.bid.update`, dan revalidasi cache rute.
  - `app/projects/actions.ts` *(Sinkronisasi Ekspor)*: Mengekspor fungsi `ubahPenawaran` bersama `kirimPenawaran` dan `batalkanPenawaran`.
  - `app/page.tsx` *(Refactor Server Component)*: Mengganti data statis dengan kueri persisten `prisma.project.findMany` (kategori status `OPEN`, diurutkan `createdAt: desc`, limit 6 entitas) di dalam boundary `<Suspense>` untuk optimalisasi streaming dan prerendering.
  - `app/projects/(catalog)/page.tsx` *(Refactor Server Component)*: Mengambil daftar proyek riil dari PostgreSQL menggunakan `prisma.project.findMany` dengan penyaringan dinamis multi-parameter (`q`, `category`, `scope`, `isCampusOnly`) serta integrasi `searchParams` asinkron.
  - `app/projects/[id]/page.tsx` *(Refactor Server Component)*: Mengekstrak parameter rute asinkron `params`, mengambil entitas proyek beserta relasi `bids` (`include: { bids: true }`) dalam satu kueri efisien bebas masalah N+1, serta meneruskannya ke komponen daun interaktif di dalam `<Suspense>`.
  - `components/features/projects/ProjectDetailClient.tsx` *(Penyelarasan)*: Menambahkan prop `initialBids` untuk menerima daftar proposal persisten langsung dari Server Component induk.
  - `components/features/client/ClientProjectCardActions.tsx` *(Berkas Baru)*: Komponen antarmuka klien untuk interaksi dashboard klien yang memicu mutasi `ubahStatusProyek` dan `hapusProyek` dengan umpan balik status responsif.
  - `app/client/dashboard/page.tsx` *(Refactor Server Component)*: Menampilkan metrik dinamis (jumlah proyek, total proposal masuk, dan agregasi escrow) berdasarkan kueri Prisma persisten, serta merender daftar proyek dengan kontrol `ClientProjectCardActions`.
  - `app/projects/template.tsx` *(Penyempurnaan Arsitektur)*: Mengisolasi Client Component yang membaca `usePathname()` ke dalam boundary `<Suspense>` guna memenuhi kaidah prerendering parsial (*Partial Prerendering / PPR*) Next.js 16.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **CRUD Lengkap 2 Entitas Terpenuhi (C, R, U, D x 2):**
    * Entitas `Project`: Create (`simpanProyek`), Read (`app/projects/(catalog)/page.tsx`, `app/projects/[id]/page.tsx`, `app/page.tsx`, `app/client/dashboard/page.tsx`), Update (`ubahStatusProyek`), Delete (`hapusProyek` dengan proteksi referensial).
    * Entitas `Bid`: Create (`kirimPenawaran` dengan transaksi atomik), Read (`include: { bids: true }` pada katalog dan detail), Update (`ubahPenawaran`), Delete (`batalkanPenawaran` dengan transaksi atomik decrement).
  - **Penghindaran Masalah N+1:** Menggunakan klausa `include: { bids: true }` pada kueri Prisma untuk memuat data proyek dan relasi penawaran dalam kueri SQL teroptimasi tunggal.
  - **Kepatuhan Arsitektur App Router & Streaming UI:** Memastikan setiap pengambilan data asinkron diletakkan di dalam boundary `<Suspense>`, memungkinkan Next.js 16 menyajikan kerangka halaman secara instan (*Streaming Server Rendering*) tanpa tersendat oleh latensi basis data.
  - **Verifikasi Build Produksi Nyata:** Berhasil melewati seluruh tahapan kompilasi `npx tsc --noEmit` (exit code 0) dan `npm run build` (exit code 0) dengan 19 halaman statis dan parsial prerender teroptimasi secara sempurna.
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Menyempurnakan capaian Sub-CPMK 3 materi Pekan 6, mencakup CRUD lengkap dua entitas relasional, data fetching di Server Components, pagination/filtering berbasis URL searchParams, dan pencegahan N+1 query problem.
  - **Keamanan Komputasi & Siber (KKS):** Menjamin seluruh kueri pencarian teks bebas dari SQL Injection melalui *parameterized queries* bawaan Prisma ORM, memverifikasi kepemilikan dan status penawaran sebelum mutasi (Broken Object Level Authorization / BOLA mitigation), dan memvalidasi tipe parameter masukan rute.
  - **Kriptografi:** Mengintegrasikan status identitas terverifikasi (*Verified Student*) ke dalam data penawaran mahasiswa yang tersimpan secara terstruktur di PostgreSQL.


### Tahap 7: Penutupan & Persiapan Rilis Milestone v0.2 (Sub-CPMK 3, Tugas 2 PAW)

- **Tanggal / Waktu Interaksi:** 1 November 2026, 16:15 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Quality Assurance Agent / Full Project Mentor)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Milestone v0.2: Dokumentasi Matriks Uji CRUD, Pembuktian Validasi Server, dan Verifikasi Build Rilis)
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `README.md` *(Pembaruan Dokumentasi Spesifikasi v0.2)*:
    1. Menyusun Changelog komprehensif dari Milestone v0.1 (UI statis) menuju v0.2 (Server Actions & PostgreSQL persisten via Prisma ORM 7).
    2. Menuliskan panduan langkah demi langkah eksplisit (reproduktif) untuk instalasi dependensi, konfigurasi `.env`, migrasi DDL, generasi client, dan seeding Prisma 7.
    3. Menyajikan Tabel Matriks 10 Skenario Uji (8 operasi CRUD + 2 pengujian integritas relasi) dengan tingkat kelulusan 100% (10 dari 10 skenario LULUS, melampaui ambang batas $\ge 90\%$).
    4. Mendokumentasikan 3 bukti konkret penolakan validasi sisi server (Zod `safeParse` & `superRefine`) terhadap manipulasi DevTools, batas ambang upah/durasi, dan tanggal masa lampau dengan pesan galat terstruktur per-field.
  - `AI_LOG.md` *(Pencatatan Penutupan)*: Menyelesaikan rekam jejak rekayasa perangkat lunak untuk seluruh siklus Tugas 2 PAW (Pekan 4, 5, dan 6).
- **Ringkasan Capaian Teknis Milestone v0.2:**
  - **Pemodelan Data Relasional:** Model 1:N `Project` dan `Bid` berhasil dimigrasikan ke PostgreSQL 17 dengan batasan integritas referensial `onDelete: Restrict` dan indeks performa kueri.
  - **Seeding Sintetis Realistis:** Basis data diinisialisasi secara idempoten dengan 6 entitas `Project` bervariasi dan 6 entitas `Bid` berelasi tanpa memuat PII nyata mahasiswa.
  - **Operasi CRUD Lengkap & Transaksi Atomik:** 8 operasi kueri (Create, Read, Update, Delete x 2 entitas) telah aktif dan terhubung ke Server Actions Next.js 16, dengan operasi bidding terikat transaksi ACID `$transaction`.
  - **Validasi Server & Aksesibilitas:** Seluruh masukan formulir divalidasi dengan Zod di server, menghasilkan atribut ARIA semantik (`aria-invalid`, `aria-describedby`, `<p role="alert">`) untuk kepatuhan WCAG 2.2 AA.
  - **Verifikasi Kualitas Produksi:** Lulus pengujian kompilasi statis TypeScript (`npx tsc --noEmit` exit code 0) dan build produksi Next.js 16 (`npm run build` exit code 0) dengan 19 rute teroptimasi (PPR & Static).
- **Korelasi 3 Mata Kuliah Terintegrasi:**
  - **Pengembangan Aplikasi Web (PAW):** Memenuhi 100% rubrik penilaian R2 Tugas 2 (K1 Kebenaran CRUD 40 poin, K2 Validasi masukan 20 poin, K3 Pemodelan data 20 poin, K4 Demonstrasi dan penguasaan 20 poin).
  - **Keamanan Komputasi & Siber (KKS):** Memitigasi risiko OWASP Top 10: Broken Access Control (A01), Cryptographic Failures (A02), Injection (A03), dan Security Misconfiguration (A05) melalui isolasi Docker, signed session, sanitasi data, dan penanganan galat aman.
  - **Kriptografi:** Menerapkan penandatanganan cookie sesi HMAC-SHA256 (HS256) serta menyiapkan persistensi PostgreSQL untuk digest SHA-256 portofolio dan tanda tangan asimetris pada tugas berikutnya.


### Tahap 8: Resolusi Unstable Value `new Date()` & Partial Prerendering Boundary Next.js 16

- **Tanggal / Waktu Interaksi:** 1 November 2026, 16:17 WIB
- **Asisten AI:** Gemini (Role: Full Project Mentor & Lead Architect)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Penguatan Arsitektur Next.js 16 Cache Components & PPR)
- **Komponen / Berkas yang Dimodifikasi:**
  - `app/page.tsx`: Memisahkan pemanggilan data persisten ke dalam sub-komponen `HomeCatalogSection` di dalam `<Suspense>` serta memanggil `await connection()` dari `next/server`.
  - `app/projects/(catalog)/page.tsx`: Menambahkan `await connection()` pada `ProjectsCatalog` sebelum eksekusi `prisma.project.findMany`.
  - `app/projects/[id]/page.tsx`: Membungkus konten data `ProjectDetailContent` ke dalam `<Suspense>` boundary dan menyematkan `await connection()`.
  - `app/client/dashboard/page.tsx`: Memisahkan metrik dan daftar proyek klien ke dalam sub-komponen `DashboardContent` di dalam `<Suspense>` dengan `await connection()`.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Akar Masalah:** Next.js 16 (dengan opsi `cacheComponents: true` dan `partialPrefetching: true`) mendeteksi instansiasi `new Date()` (yang dihasilkan oleh driver adapter basis data Prisma saat mem-parse kolom timestamp `createdAt`/`deadline`) selama tahap *static prerendering*. Hal ini memicu galat runtime: *"Next.js encountered the unstable value `new Date()` while prerendering"*.
  - **Solusi Arsitektural:** Memanfaatkan API resmi Next.js 16 `await connection()` dari `next/server` untuk secara eksplisit mendeklarasikan bahwa pembacaan data basis data bersifat dinamis pada fase *request-time*. Selain itu, seluruh pemanggilan data dinamis diletakkan di dalam boundary `<Suspense>`, sehingga cangkang statis halaman (*static shell*) dapat di-prerender secara instan (PPR) sementara konten dinamis di-stream secara asinkron.
  - **Verifikasi Hasil:** `npm run build` sukses 100% (exit code 0) dengan tanda `◐ (Partial Prerender)` pada rute `/`, `/projects`, `/projects/[id]`, dan `/client/dashboard`.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web (PAW):** Mengoptimalkan performa rendering Next.js 16 App Router melalui kombinasi *Streaming SSR*, *Partial Prerendering (PPR)*, dan penanganan nilai dinamis non-deterministik secara elegan.


### Tahap 9: Penanganan Hydration Mismatch & Graceful Database Fallback

- **Tanggal / Waktu Interaksi:** 1 November 2026, 16:25 WIB
- **Asisten AI:** Gemini (Role: Full Project Mentor & Lead Architect)
- **Kompatibilitas Tugas:** Tugas 2 PAW (Sub-CPMK 3 - Resiliensi Basis Data & Pencegahan Hydration Error)
- **Komponen / Berkas yang Dimodifikasi:**
  - `components/layout/NavbarSearchBar.tsx`: Menambahkan atribut `suppressHydrationWarning` pada tag `<input>` pencarian navbar.
  - `app/page.tsx`, `app/projects/(catalog)/page.tsx`, `app/projects/[id]/page.tsx`, `app/client/dashboard/page.tsx`: Menerapkan blok pertahanan `try/catch` pada kueri Prisma ORM 7 dengan pengetikan tipe kuat `Prisma.ProjectGetPayload`.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Isu 1 (Hydration Mismatch):** Ekstensi peramban pengguna (seperti pengelola kata sandi atau autofill) menyuntikkan atribut dinamis `fdprocessedid` ke elemen `<input>`. Hal ini menyebabkan ketidakcocokan antara HTML hasil SSR dan DOM klien. Penambahan `suppressHydrationWarning` menyelesaikan peringatan ini secara ramah tanpa menonaktifkan fungsi React.
  - **Isu 2 (Database Connection Failure):** Ketika daemon Docker Desktop dalam keadaan *Stopped* atau kontainer PostgreSQL sedang inisialisasi, pemanggilan Prisma tanpa `try/catch` memicu *fatal unhandled exception*. Dengan membungkus kueri dalam `try/catch` yang mengembalikan *empty state* atau penanganan anggun (*graceful degradation*), server tidak lagi *crash* secara total.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web (PAW):** Menjamin stabilitas antarmuka pengguna terhadap anomali lingkungan klien peramban dan kegagalan sementara jaringan basis data.


### Tahap 11: Realokasi Port Host PostgreSQL ke 5433 untuk Menghindari Bentrok Port

- **Tanggal / Waktu Interaksi:** 1 November 2026, 16:53 WIB
- **Asisten AI:** Gemini (Role: Full Project Mentor & Lead Architect)
- **Kompatibilitas Tugas:** Tugas 2 PAW & Tugas 2 Keamanan Siber (Pengerasan Kontainer & Isolasi Port)
- **Komponen / Berkas yang Dimodifikasi:**
  - `compose.yaml`: Mengubah binding port host dari `"5432:5432"` menjadi `"5433:5432"`.
  - `.env` & `.env.example`: Memperbarui `DATABASE_URL` ke port `5433`.
  - `README.md`: Memperbarui dokumentasi port koneksi PostgreSQL lokal menjadi `5433`.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Kebutuhan Pengembang:** Port host `5432` telah terikat secara permanen untuk proyek lain di mesin pengembang (`postgres_container`). Demi menjaga independensi lingkungan tanpa mengganggu proyek lain yang sudah ada, port pemetaan host Studance dipindahkan ke `5433`.
  - **Tindakan Resolusi:**
    1. Mengaktifkan kembali `postgres_container` pada port bawaan `5432`.
    2. Menjalankan kontainer Studance `student-marketplace-db-1` pada port host `5433` (`5433:5432`).
    3. Menjalankan migrasi DDL `npx prisma migrate deploy` dan seeding `npx prisma db seed` ke `127.0.0.1:5433`.
    4. Memvalidasi build produksi Next.js 16 (`npm run build`) dengan exit code 0.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web (PAW):** Fleksibilitas konfigurasi *connection string* Prisma ORM 7 via environment variables.
  - **Keamanan Komputasi & Siber (KKS):** Isolasi multi-tenant antar-layanan kontainer di lingkungan host pengembang tanpa saling memengaruhi.


---

## Log Riwayat Penggunaan AI — Section 4: Kriptografi (Tugas 2 Kriptografi - Pekan 4)

### Tahap 1: Modul Enkripsi Simetris AES-256-GCM, Proposal Vault, & Pengujian Otomatis

- **Tanggal / Waktu Interaksi:** 1 November 2026, 19:45 WIB
- **Asisten AI:** Gemini (Role: Cryptography Implementation Agent & Lead Architect)
- **Kompatibilitas Tugas:** Tugas 2 Kriptografi (Sub-CPMK 1, 2, 3 - Materi Pekan 4: Block Cipher, Stream Cipher, AES, dan Mode Operasi)
- **Komponen / Berkas yang Dimodifikasi / Dibuat:**
  - `lib/crypto/symmetric.ts`: Modul enkripsi simetris terautentikasi (AEAD) berbasis AES-256-GCM menggunakan API native `node:crypto`.
  - `lib/crypto/proposal-vault.ts`: Modul adaptor tingkat tinggi *Proposal Vault* yang mengintegrasikan enkripsi simetris dengan digest SHA-256 berkas pengerjaan proyek dari Tugas 1 (`document-signer.ts`).
  - `lib/crypto/tests/symmetric.test.ts`: Rangkaian skenario pengujian otomatis berbasis `tsx` dan `node:assert` mencakup 1 uji positif dan 4 uji kondisi tidak sah (fail-closed, tampering, wrong key, context-swapping, broken connection).
  - `KEPUTUSAN.md`: Dokumen arsitektur dan justifikasi pemilihan mekanisme kriptografi yang memenuhi kriteria rubrik penilaian K1, K2, K3, K4, dan K5.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Spesifikasi Teknis Modul Enkripsi:** Mengimplementasikan algoritma `aes-256-gcm` dengan panjang kunci 256-bit (`KEY_LENGTH = 32`), CSPRNG `randomBytes`, IV/Nonce 96-bit (`NONCE_LENGTH = 12`) per rekomendasi NIST SP 800-38D, serta Authentication Tag 128-bit (`TAG_LENGTH = 16`). Format keluaran adalah Buffer paket terpadu berurutan `[Nonce || Ciphertext || AuthTag]`.
  - **Prinsip Fail-Closed:** Pada fungsi dekripsi `decryptPayload`, kegagalan verifikasi integritas ditangkap secara aman dan melempar eksepsi spesifik `InvalidTag: Autentikasi integritas data gagal` guna mencegah kebocoran data terkorupsi atau eksploitasi bit-flipping.
  - **Integrasi Komponen Dasar Tugas 1:** Modul `sealProposal` memanfaatkan `calculateDocumentHash` dari `document-signer.ts` untuk menghitung digest SHA-256 dari berkas lampiran proposal. Metadata tersebut disertakan ke dalam serialisasi payload sebelum dienkripsi.
  - **Pengikatan Konteks Kriptografis (AAD):** Nilai `proyek:${proyekId}|student:${studentId}` dipasok sebagai *Additional Authenticated Data* (AAD) pada AES-GCM untuk memastikan paket proposal tidak dapat dipindahkan atau diklaim pada proyek/mahasiswa lain (*context-swapping attack*).
  - **Pengujian Otomatis:** Memverifikasi 5 skenario uji:
    1. `[UJI-01]` Round-trip enkripsi dan dekripsi proposal yang sah (100% identik) serta keunikan nonce per pemanggilan.
    2. `[UJI-02]` Deteksi manipulasi 1 byte ciphertext yang langsung ditolak oleh tag GHASH (fail-closed).
    3. `[UJI-03]` Penolakan seketika saat mendekripsi dengan kunci simetris 256-bit lain.
    4. `[UJI-04]` Penolakan dekripsi proposal jika ID proyek atau ID mahasiswa pada AAD ditukar (*context separation*).
    5. `[UJI-05]` Deteksi anomali pada integritas berkas lampiran Tugas 1 (`document-signer.ts`) terhadap hash yang tersimpan dalam vault.
### Tahap 2: Manajemen Kunci di Luar Repositori (HKDF RFC 5869), Validasi Masukan di Batas Kripto, & Pengujian Pekan 5 & 6

- **Tanggal / Waktu Interaksi:** 1 November 2026, 20:05 WIB
- **Asisten AI:** Gemini (Role: Cryptography Implementation Agent & Lead Architect)
- **Kompatibilitas Tugas:** Tugas 2 Kriptografi (Sub-CPMK 3 - Materi Pekan 5 & 6: AEAD, Nonce, HMAC, HKDF, Batas Kepercayaan, dan Manajemen Kunci; Rubrik R2 K3 & K4)
- **Komponen / Berkas yang Dimodifikasi / Dibuat:**
  - `lib/crypto/key-manager.ts`: Modul siklus hidup kunci (pembangkitan CSPRNG 256-bit, penyimpanan aman di luar repositori dengan izin POSIX `0o600` dan proteksi anti-penimpaan `O_EXCL`, pemuatan aman *fail-closed*, serta penurunan subkunci HKDF-SHA256 RFC 5869).
  - `lib/crypto/input-validator.ts`: Modul penegakan batas kepercayaan (*Trust Boundary*) dengan pendekatan *Strict Allowlist*, normalisasi teks Unicode NFC (`normalize('NFC')`), penolakan tipe numerik tidak aman (`NaN`, `Infinity`, `boolean`), dan proteksi *fail-closed*.
  - `lib/crypto/proposal-vault.ts`: Memutakhirkan adaptor *Proposal Vault* untuk memvalidasi masukan secara deklaratif dan menurunkan subkunci enkripsi spesifik via HKDF (`studance:v0.2:proposal-encryption`) sebelum enkripsi/dekripsi.
  - `lib/crypto/tests/key-and-validation.test.ts`: Rangkaian pengujian otomatis baru dengan runner `tsx` yang memvalidasi kondisi batas (CSPRNG, `O_EXCL`, HKDF domain isolation, Unicode normalization NFC vs NFD, strict allowlist, boolean/NaN trap, dan penolakan izin terbuka 0o644 / kunci rusak).
  - `KEPUTUSAN.md`: Memutakhirkan Bagian 3 dan 4 dengan dokumentasi siklus hidup kunci, prinsip *Key Usage* NIST SP 800-57, rincian HKDF RFC 5869, serta pemetaan 10 skenario pengujian komprehensif.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Siklus Hidup & Isolasi Kunci:** Menerapkan siklus *Bangkitkan › Simpan › Muat › Pakai › Ganti › Musnahkan* sesuai NIST SP 800-57. Kunci disimpan di luar repositori (`~/.studance/master.key`) dengan izin `0o600` dan flag eksklusif `wx` (`O_EXCL`) agar kunci lama tidak tertimpa. Pada platform POSIX, sistem memverifikasi `st_mode & 0o077` untuk menolak berkas jika izin terlalu terbuka.
  - **Prinsip "Satu Kunci, Satu Tujuan" (HKDF RFC 5869):** Menurunkan subkunci terisolasi secara matematis untuk enkripsi proposal (`studance:v0.2:proposal-encryption`), terpisah dari token badge atau audit log, mencegah eksploitasi silang antar-primitif.
  - **Sanitasi di Batas Kepercayaan:** Menghindari anomali kanonisasi di mana teks yang bermakna sama memiliki representasi biner berbeda (misal Unicode NFC vs NFD pada karakter beraksen) yang dapat merusak kalkulasi hash atau verifikasi tag. Menolak injeksi atribut tak dikenal (*Strict Allowlist*) dan jebakan tipe JavaScript/Python (`true == 1`, `NaN`).
  - **Hasil Pengujian Komprehensif:** 10 dari 10 skenario uji (5 pada `symmetric.test.ts` dan 5 pada `key-and-validation.test.ts`) lulus 100% (*zero regression*).
- **Korelasi 3 Mata Kuliah:**
  - **Kriptografi:** Memenuhi rubrik R2 K3 (Penanganan Masukan & Kunci: CSPRNG, HKDF RFC 5869, izin 0o600, fail-closed) dan K4 (Pengujian Kondisi Tidak Sah) secara paripurna.
  - **Keamanan Komputasi & Siber:** Menerapkan prinsip *Principle of Least Privilege* pada izin berkas sistem operasi, pertahanan terhadap serangan injeksi objek / *prototype pollution*, serta mitigasi kebocoran kunci di repositori publik.
  - **Pengembangan Aplikasi Web:** Menyediakan kontrak data yang bersih dan tervalidasi sebelum menyentuh lapisan persistensi PostgreSQL / Prisma ORM dan integrasi Server Actions Next.js 16.

---

## Log Riwayat Penggunaan AI — Section 4: Praktikum Modul 6 — PostgreSQL dan Prisma ORM 7

### Tahap 1: Branch Praktikum, Seeding Idempoten via Upsert, Verifikasi Transaksi Rollback, & Dokumen Teknis Modul 6

- **Tanggal / Waktu Interaksi:** 5 November 2026, 21:20 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Database Specialist / Full Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 6: PostgreSQL dan Prisma ORM 7; Bobot 3,75% Dokumen Teknis)
- **Komponen / Berkas yang Dimodifikasi / Dibuat:**
  - `prisma/seed.ts`: Memperbarui skrip seeding basis data sintetis dari pendekatan destruktif (`deleteMany` + `create`) menjadi metode non-destruktif idempoten berbasis `upsert` dengan pengenal deterministik (`seed-proj-001` s.d. `seed-proj-006` dan `seed-bid-001` s.d. `seed-bid-006`).
  - `docs/praktikum/modul-06.md`: Menyusun dokumen laporan teknis formal Praktikum Modul 6 secara komprehensif mengikuti kerangka baku 8 bagian:
    1. Rancangan Data (Diagram relasi `Project` 1 : N `Bid`, indeks, primary/foreign key, dan analisis bisnis mendalam aturan `onDelete: Restrict` vs `CASCADE` vs `SET NULL`).
    2. Skema dan Migrasi (Cuplikan `schema.prisma`, DDL `migration.sql`, dan blok luaran psql `\d "Bid"` serta `\d "Project"`).
    3. Seed dan Prisma Client (Log terminal eksekusi seed 2x berturut-turut, justifikasi pemisahan PrismaClient di `seed.ts` dan larangan impor `lib/prisma.ts` terkait direktif `"server-only"`).
    4. Operasi CRUD (Tabel pemetaan operasi `Project` dan `Bid`, metode Prisma Client, kode galat `P2002`, `P2003`, `P2025`, mitigasi kebocoran skema / OWASP Top 10 A05).
    5. Transaksi dan Rollback (Analisis penolakan penghapusan relasi tanpa transaksi via `P2003`, bukti empiris log kueri pengujian atomisitas transaksi rollback).
    6. Skenario Uji (Matriks 10 skenario uji CRUD dan relasi dengan hasil aktual dan tingkat kelulusan 100%).
    7. Kendala dan Penyelesaian (Pembersihan cache `ENOSPC` NPM, binding port Docker/WSL 5432, dan pemisahan siklus hidup `generate`/`seed` Prisma 7).
    8. Catatan Pemanfaatan AI (Daftar prompt, peran agen, komponen yang dihasilkan, dan metode verifikasi mandiri).
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Sifat Idempoten Seeding:** Penggunaan `prisma.project.upsert` dan `prisma.bid.upsert` memastikan bahwa eksekusi berulang tidak memicu pelanggaran `P2002` (*unique constraint failed*) atau penambahan duplikasi record, menjaga konsistensi state awal tepat pada 6 entitas `Project` dan 6 entitas `Bid`.
  - **Pemisahan Lingkungan Runtime:** Mengonfirmasi bahwa skrip seed yang dijalankan oleh runner CLI Node.js (`tsx`) wajib menginisialisasi instans `PrismaClient` tersendiri, memuat `dotenv/config`, serta menutup koneksi secara eksplisit via `prisma.$disconnect()` pada blok `finally`, terisolasi dari Next.js RSC yang diproteksi oleh `"server-only"`.
  - **Verifikasi Atomisitas ACID:** Menguji transaksi batch `prisma.$transaction` di mana operasi pertama (`prisma.bid.deleteMany`) valid namun operasi kedua (`prisma.project.delete`) sengaja digagalkan dengan target ID fiktif (`P2025`). Terbukti secara empiris melalui kueri `SELECT COUNT(*)` bahwa seluruh perubahan operasi pertama dibatalkan (*rolled back*) secara sempurna oleh mesin PostgreSQL.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Mengintegrasikan model relasi 1:N PostgreSQL pada Next.js 16 App Router dengan Prisma ORM 7, Server Actions, dan Zod validation, memenuhi target Sub-CPMK 3 (Tugas 2 v0.2 & Praktikum Modul 6).
  - **Kriptografi:** Memastikan data proposal dalam tabel `Bid` mempertahankan referensi integritas terhadap digest SHA-256 dan kunci enkripsi simetris AES-256-GCM tanpa risiko record terhapus sepihak.
  - **Keamanan Komputasi & Siber:** Menerapkan kontrol integritas referensial data (*onDelete: Restrict*), isolasi database port Docker non-root, serta translasi galat Prisma tanpa mengekspos informasi skema internal ke peramban publik (OWASP Top 10 A05).



---

## Log Riwayat Penggunaan AI — Section 5: Praktikum Modul 7 — Debugging dan Telaah Kode

### Tahap 1: Konfigurasi Debugger VS Code, Perbaikan Konversi Tipe Zod, Error Boundary Segmen Dinamis, dan Dokumen Teknis Modul 7

- **Tanggal / Waktu Interaksi:** 20 November 2026, 13:20 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Debugging Agent / Lead Architect)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 7: Debugging dan Telaah Kode; Bobot 3,75% Dokumen Teknis)
- **Komponen / Berkas yang Dimodifikasi / Dibuat:**
  - `.vscode/launch.json`: Membuat konfigurasi debugging resmi Next.js 16 (`Next.js: debug server-side`, `Next.js: debug client-side`, dan `Next.js: debug full stack` dengan inspector flag `--inspect` dan `debugWithChrome`).
  - `lib/prisma.ts`: Menegaskan opsi log query, warn, dan error (`log: ["query", "warn", "error"]`) agar kueri SQL dan kode galat Prisma (P2002, P2003, P2025) tampil di terminal debugging.
  - `lib/skema.ts`: Memperbaiki jebakan boolean coercion pada `isCampusOnly` dengan mengganti `z.coerce.boolean()` menjadi `z.union([z.boolean(), z.stringbool()]).default(false)` guna mencegah evaluasi string `"false"` menjadi `true`.
  - `app/projects/[id]/error.tsx`: Membuat komponen Client Component error boundary dengan penangkapan `console.error(error)` di dalam `useEffect`, presentasi ramah pengguna disertai `error.digest`, serta tombol pemulihan interaktif `retry()` / `reset()`.
  - `app/projects/[id]/actions.ts` & `app/client/projects/actions.ts`: Menata ulang penanganan galat Server Action agar `redirect()` selalu berada di luar blok `try...catch` (mencegah penangkapan keliru `NEXT_REDIRECT`) dan galat konkurensi database `P2025` diteruskan ke `error.tsx` (tidak ditelan diam-diam).
  - `components/features/projects/ProposalBidForm.tsx`: Mengoreksi pola reaktivitas penghitung sisa karakter dari anti-pattern `useState` + `useEffect([])` menjadi nilai turunan murni saat proses render (`1500 - teksProposal.length`).
  - `docs/praktikum/modul-07.md`: Menyusun dokumen teknis formal Modul 7 mencakup 7 bab standar: Lingkungan Debugger, Daftar Galat, Catatan Penelusuran (4 galat), Keputusan Teknis, Telaah Kode, Kendala & Penyelesaian, dan Catatan Pemanfaatan AI.
  - `docs/praktikum/image/modul-07/`: Membuat direktori khusus untuk menampung tangkapan layar pengujian.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Resolusi Boolean Coercion (Zod 4):** `z.coerce.boolean()` memanfaatkan fungsi bawaan JavaScript `Boolean(input)`. Di JavaScript, setiap string non-kosong bernilai truthy (`Boolean("false") === true`), sehingga opsi non-eksklusif kampus tidak pernah tersimpan sebagai `false`. Penggunaan `z.stringbool()` memetakan `"true"` ke `true`, `"false"` ke `false`, dan menolak string acak secara deterministik.
  - **Integritas Navigasi Server Action (`NEXT_REDIRECT`):** `redirect()` di Next.js App Router bekerja dengan melempar eksepsi khusus. Membungkus `redirect()` di dalam `try...catch` membuat navigasi dibatalkan karena eksepsi ditelan oleh blok `catch`. Penempatan `redirect()` di luar `try...catch` menjamin pengalihan rute berjalan sukses setelah operasi database selesai.
  - **Transparansi Galat (OWASP A10 Mishandling of Exceptional Conditions):** Menelan galat Prisma (`P2003` foreign key violation dan `P2025` record not found) dengan sekadar mencetak string statis membahayakan auditabilitas sistem. Meneruskan galat `P2025` ke error boundary memungkinkan pengguna mendapatkan antarmuka pemulihan dengan `error.digest` tanpa membocorkan struktur skema database internal.
  - **Reaktivitas UI Bebas Efek:** Menghitung sisa karakter secara langsung pada saat render menghilangkan potensi *stale state* akibat dependency array kosong pada `useEffect`, mencegah *unnecessary re-renders*, serta menjamin kode bersih dari peringatan ESLint `react-hooks/exhaustive-deps`.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Penegakan standar debugging Next.js App Router, perbaikan Server Actions, dan implementasi Error Boundary tingkat segmen rute dinamis (Sub-CPMK 3).
  - **Kriptografi:** Konsistensi referensi data penawaran pada relasi `Bid` dan `Project` tanpa risiko kehilangan integritas hash SHA-256 dan segel digital akibat operasi penghapusan tidak terencana.
  - **Keamanan Komputasi & Siber:** Mitigasi *OWASP Top 10 A10 (Mishandling of Exceptional Conditions)* melalui penanganan eksepsi terstruktur, isolasi logging query sensitif, dan pencegahan kebocoran informasi stack trace ke peramban publik via hash `error.digest`.


### Tahap 2: Audit Runtime, Standarisasi Bukti Pengujian, dan Finalisasi Dokumen Teknis Modul 7

- **Tanggal / Waktu Interaksi:** 20 November 2026, 13:40 WIB
- **Asisten AI:** Gemini (Role: Software Engineering & Debugging Agent / Lead Architect)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 7: Debugging dan Telaah Kode; Penyiapan Bukti & Commit)
- **Komponen / Berkas yang Dimodifikasi:**
  - `docs/praktikum/modul-07.md`: Memutakhirkan draf laporan teknis dengan panduan penangkapan layar terperinci (`ss-01` s.d. `ss-05`), format baku komentar telaah peer review dengan blok saran/suggestion, serta kerangka respons tanggapan telaah kode.
  - `AI_LOG.md`: Mencatat siklus audit dan verifikasi bebas galat linter dan compiler.
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Verifikasi Linter & Pemeriksa Tipe:** Memastikan seluruh komponen dan modul lulus uji statis tanpa pengecualian (`npx tsc --noEmit` exit code 0 dan `npm run lint` 0 errors).
  - **Kerapian Git:** Memastikan berkas rahasia `.env`, build cache `.next`, dan Prisma client yang dihasilkan (`generated/`) tidak di-stage atau di-commit ke repositori Git.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Menjaga kebersihan pohon kerja Git dan konsistensi artefak dokumentasi akademik.
  - **Kriptografi:** Pencegahan kebocoran artefak kunci dan berkas sensitif dari riwayat pelacakan Git.
  - **Keamanan Komputasi & Siber:** Kepatuhan terhadap *Git Hygiene* dan standar integritas repositori perangkat lunak.


---

## Log Riwayat Penggunaan AI — Bagian: Modul 8 PAW (RESTful API v1)

### Tahap 1: Implementasi RESTful API v1 untuk Entitas Project & Bid (RFC 9457)

- **Tanggal / Waktu Interaksi:** 30 November 2026, 13:23 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 8 — Bagian 1, 2, dan 3)
- **Komponen / Berkas yang Dimodifikasi / Dibuat:**
  - `lib/skema.ts`: Menambahkan `STATUS_PROYEK`, `skemaProjectBaru`, `skemaProjectUbah`, `skemaKueriProject`, dan `skemaId` tanpa mengubah skema dan ekspor lama Modul 5/6.
  - `lib/api/problem.ts`: Membuat helper `problem()`, `galatValidasi()`, `bacaJson()`, dan `bacaId()` berstandar RFC 9457 (`application/problem+json`).
  - `app/api/v1/projects/route.ts`: Implementasi `GET` (paginasi + filter kategori via `$transaction([findMany, count])`) dan `POST` (201 Created + header `Location`).
  - `app/api/v1/projects/[id]/route.ts`: Implementasi `GET` (200/400/404), `PATCH` (200/400/404/422 + tangkap `P2025`), dan `DELETE` (204/400/404/409 Conflict jika masih memiliki Bid).
  - `app/api/v1/projects/[id]/bids/route.ts`: Implementasi `GET` daftar Bid milik Project terurut terbaru (`createdAt: "desc"`).
- **Deskripsi Perubahan & Alasan Teknis:**
  - **Validasi ID Hibrida (`skemaId`):** Menggunakan `z.union([z.cuid(), z.string().regex(/^seed-proj-\d{3,}$/)])` karena `prisma/schema.prisma` menggunakan `@default(cuid())` untuk entitas baru sedangkan `prisma/seed.ts` menggunakan ID deterministik (`seed-proj-001` s.d. `seed-proj-006`). Input invalid seperti `"abc"`, `"0"`, `"-3"`, atau karakter spasi/simbol tetap ditolak dengan 400 Bad Request.
  - **Pencegahan Injeksi Default pada PATCH:** Memisahkan `skemaProjectDasar` tanpa `.default()` agar `skemaProjectUbah` (`partial().refine(...)`) tidak menyuntikkan nilai default saat payload `{}` dikirim.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Implementasi Route Handlers Next.js 16 App Router, paginasi deterministik, dan kontrak error RFC 9457.
  - **Kriptografi:** Menjaga integritas referensi relasi `Project`–`Bid` (penolakan `409 Conflict` sebelum penghapusan agar sejalan dengan `onDelete: Restrict`).
  - **Keamanan Komputasi & Siber:** Validasi masukan ketat di batas API (Zod 4), pencegahan kebocoran stack trace/query SQL/pesan internal Prisma ke klien, dan sanitasi parameter dinamis `id`.

### Tahap 2: Spesifikasi Kontrak OpenAPI 3.1.0 & Dokumentasi Statis Redocly (Bagian 4)

- **Tanggal / Waktu Interaksi:** 30 November 2026, 13:28 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 8 — Bagian 4: Kontrak OpenAPI 3.1 & Redocly)
- **Komponen / Berkas yang Dibuat:**
  - `docs/api/openapi.yaml`: Kontrak OpenAPI `3.1.0` untuk 6 operasi `/projects`, `/projects/{id}`, dan `/projects/{id}/bids` lengkap dengan komponen `IdProject`, `KategoriProyek`, `StatusProyek`, `ProjectBaru`, `ProjectUbah` (`minProperties: 1`), `Project`, `DetailProject`, `HalamanProject`, `Bid`, `DaftarBid`, dan `Problem` (RFC 9457).
  - `redocly.yaml`: Konfigurasi linter Redocly (`extends: recommended`, `no-server-example.com: off`).
  - `docs/api/index.html`: Bundel dokumentasi HTML statis hasil `npx @redocly/cli build-docs` (300 KiB).
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menyelaraskan tipe nullable OpenAPI 3.1.0 menggunakan array tipe (`type: ["string", "null"]`) alih-alih `nullable: true` (OpenAPI 3.0).
  - Menambahkan respons `500` (`Problem`) pada setiap operasi agar 100% sinkron dengan blok `catch` pada seluruh Route Handler.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Dokumentasi kontrak RESTful API berbasis OpenAPI 3.1.0 dan validasi skema otomatis via Redocly CLI.
  - **Kriptografi:** Penyiapan struktur `security: []` eksplisit di tingkat root sebelum integrasi autentikasi token pada modul berikutnya.
  - **Keamanan Komputasi & Siber:** Kontrak error standar RFC 9457 (`application/problem+json`) serta batasan panjang/rentang numerik yang identik dengan validasi server.

### Tahap 3: Penyelarasan `galatValidasi`, Pengujian Manual (Bagian 5), & Dokumen Teknis Modul 8

- **Tanggal / Waktu Interaksi:** 30 November 2026, 14:06 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 8 — Bagian 5 & Bagian H: Dokumen Teknis)
- **Komponen / Berkas yang Dimodifikasi / Dibuat:**
  - `lib/api/problem.ts`: Memperbaiki `galatValidasi()` agar membongkar `{ formErrors, fieldErrors } = z.flattenError(error)` dan mengirimkan `detail: formErrors[0] ?? ...` serta `errors: fieldErrors` agar selaras 100% dengan `Problem.properties.errors` di `docs/api/openapi.yaml`.
  - `docs/praktikum/modul-08.md`: Menyusun Dokumen Teknis Modul 8 lengkap (Bagian 1–7) termasuk tabel 15 kasus uji `curl.exe -i` (100% lulus), keluaran `400`/`404`/`409`/`422`, bukti screenshot Redocly & Thunder Client (`docs/praktikum/image/modul-08/`), serta analisis keputusan teknis berdasarkan RFC 9110 & RFC 9457.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Verifikasi fungsional penuh 6 operasi RESTful API v1 dan dokumentasi teknis terstruktur.
  - **Kriptografi:** Validasi integritas relasi `Project`–`Bid` pada pengujian konflik `409` (`DELETE /projects/seed-proj-001`).
  - **Keamanan Komputasi & Siber:** Audit respons galat RFC 9457 bebas kebocoran informasi internal dan pembatasan paginasi (`batas <= 50`).


---

## Log Riwayat Penggunaan AI — Section 12: Pengembangan Aplikasi Web (Praktikum Modul 9 — Pekan 10)

### Tahap 1: Konsumsi Layanan Eksternal dari Server — Frankfurter API Kurs USD ke IDR (Bagian 1)

- **Tanggal / Waktu Interaksi:** 10 Desember 2026, 00:30 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 9 — Bagian 1: Layanan Eksternal dari Server)
- **Komponen / Berkas yang Dibuat / Dimodifikasi:**
  - `.env.example` (Dibuat baru): Menyimpan template nama variabel lingkungan (`DATABASE_URL=`, `KURS_API_URL=`, `KURS_API_KEY=`) tanpa nilai rahasia.
  - `.gitignore` (Diperbarui): Menambahkan `!.env.example` tepat di bawah aturan `.env*` agar `.env.example` dapat di-commit sementara berkas `.env*` rahasia tetap terabaikan.
  - `lib/eksternal/kurs.ts` (Dibuat baru): Modul `server-only` pemanggil Frankfurter API (`base=USD&symbols=IDR`) dengan batas waktu `AbortSignal.timeout(3000)`, pemeriksaan `res.ok`, validasi skema respons Zod (`SkemaKurs`), dan pola *graceful fallback* mengembalikan `null` tanpa melempar galat.
  - `app/api/v1/kurs/route.ts` (Dibuat baru): Route Handler `GET /api/v1/kurs` yang mengembalikan `200 OK` dengan header `Cache-Control: no-store` saat data tersedia, atau `503 Service Unavailable` berformat RFC 9457 (`problem()`) saat layanan eksternal gagal.
  - `docs/api/openapi.yaml` (Diperbarui): Menambahkan tag `External`, path `GET /kurs` (`operationId: ambilKurs`) dengan respons `200` (beserta header `Cache-Control`) dan `503` (`Problem`), serta skema `Kurs`.
- **Deskripsi Perubahan & Alasan Teknis:**
  - Mengadaptasi pola konsumsi layanan eksternal Modul 9 ke domain Studance berupa kurs referensi USD ke IDR untuk estimasi anggaran proyek mahasiswa/klien.
  - Menggunakan `import "server-only"` agar konfigurasi URL/kunci API tidak pernah bocor ke bundel JavaScript sisi klien.
  - Menerapkan *defensive parsing* dengan `SkemaKurs.safeParse(...)` dan batas waktu 3 detik untuk mencegah *hanging request* maupun *crash* akibat perubahan struktur respons pihak ketiga.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Implementasi konsumsi layanan eksternal di server melalui Route Handler Next.js 16 App Router, header `Cache-Control: no-store`, dan pembaruan kontrak OpenAPI 3.1.0.
  - **Kriptografi:** Menjaga integritas data eksternal sebelum dikonsumsi aplikasi serta memisahkan konfigurasi kunci API potensial (`KURS_API_KEY`) secara ketat di lingkungan server.
  - **Keamanan Komputasi & Siber:** Mencegah kebocoran kredensial/variabel server ke klien (`server-only` & `.gitignore`), memitigasi risiko DoS *slow upstream* via `AbortSignal.timeout(3000)`, dan memastikan respons galat `503` tidak membocorkan detail jaringan internal (RFC 9457).

### Tahap 2: Cache Components dan Revalidasi Katalog Proyek Publik (Bagian 2)

- **Tanggal / Waktu Interaksi:** 10 Desember 2026, 00:40 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 9 — Bagian 2: Cache Components dan Revalidasi)
- **Komponen / Berkas yang Dibuat / Dimodifikasi:**
  - `next.config.ts` (Diverifikasi): Opsi `cacheComponents: true` dan `partialPrefetching: true` sudah terpasang di level teratas sesuai tipe `NextConfig` Next.js `16.4.1`, seluruh konfigurasi lain (`output: "standalone"`, `experimental.agentFeedback`, `turbopack`, `rewrites`) dipertahankan.
  - `lib/layanan/projects.ts` (Dibuat baru): Fungsi data bersama `daftarProyekPublik()` bertanda `"use cache"` dengan `cacheLife("hours")` dan `cacheTag("projects")` yang mengambil daftar proyek publik berstatus `OPEN` dari Prisma beserta stempel waktu `diambilPada` (`new Date().toISOString()`).
  - `app/projects/(catalog)/page.tsx` (Diperbarui): Mengambil data katalog dari `daftarProyekPublik()`, menampilkan stempel waktu `Data diambil pukul {pukul} WIB` (`Asia/Jakarta`), dan membungkus penyaringan dinamis berbasis `searchParams` (`ProjectsCatalog`) dalam `<Suspense>` agar tidak memicu peringatan `blocking-route`.
  - `app/api/v1/projects/route.ts` (Diperbarui): Memanggil `revalidateTag("projects", "max")` tepat setelah `prisma.project.create(...)` berhasil pada `POST`.
  - `app/api/v1/projects/[id]/route.ts` (Diperbarui): Memanggil `revalidateTag("projects", "max")` tepat setelah `prisma.project.update(...)` pada `PATCH` dan `prisma.project.delete(...)` pada `DELETE` berhasil.
- **Deskripsi Perubahan & Alasan Teknis:**
  - Memisahkan secara tegas data bersama publik (`daftarProyekPublik`) yang aman masuk ke cache bersama dari data privat per pengguna (tidak ada sesi, cookies, atau data klien privat di dalam `"use cache"`).
  - Menggunakan pola *stale-while-revalidate* (`revalidateTag("projects", "max")`) hanya setelah mutasi basis data berhasil, bukan saat validasi Zod atau kueri gagal.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Penerapan Next.js 16 Cache Components (`"use cache"`, `cacheLife`, `cacheTag`, `revalidateTag`) dan streaming `<Suspense>` pada halaman katalog.
  - **Kriptografi:** Menjaga pemisahan batas eksekusi data publik ter-cache agar tidak bercampur dengan token sesi maupun operasi verifikasi identitas mahasiswa.
  - **Keamanan Komputasi & Siber:** Mencegah *cache poisoning* dan kebocoran data lintas pengguna dengan hanya meng-cache data publik bersama (*shared data*), serta memastikan invalidasi cache hanya terjadi pasca-mutasi tervalidasi.

### Tahap 3: Kondisi Memuat, Galat, dan Sebagian pada Katalog Proyek (Bagian 3)

- **Tanggal / Waktu Interaksi:** 10 Desember 2026, 00:50 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 9 — Bagian 3: Kondisi Memuat, Galat, dan Sebagian)
- **Komponen / Berkas yang Dibuat / Dimodifikasi:**
  - `components/features/projects/KartuKurs.tsx` (Dibuat baru): Server Component murni (tanpa `"use client"` dan tanpa `"use cache"`) yang memanggil `ambilKurs()`. Saat `!kurs`, menampilkan status kondisi sebagian (`role="status"`) berdesain amber agar katalog proyek tetap dapat digunakan; saat berhasil, menampilkan kurs referensi USD/IDR terformat `Intl.NumberFormat("id-ID")`, tanggal kurs, dan sumber Frankfurter API.
  - `app/projects/(catalog)/page.tsx` (Diperbarui): Memasang `<KartuKurs />` tepat di bawah informasi `Data diambil pukul {pukul} WIB` di dalam batas `<Suspense>` tersendiri agar katalog proyek yang di-cache tidak menunggu layanan eksternal.
  - `app/projects/(catalog)/loading.tsx` (Diperbarui): Menambahkan `aria-busy="true"`, teks aksesibilitas `<p className="sr-only">Memuat katalog proyek...</p>`, serta skeleton `animate-pulse` yang menyerupai header, kartu kurs, tab filter, dan grid 2 kolom kartu proyek.
  - `app/projects/(catalog)/error.tsx` (Dibuat baru): Batas galat Client Component (`"use client"`) khusus segmen katalog dengan `useEffect` mencatat `console.error("galat katalog proyek", error.digest)`, tampilan ramah pengguna `role="alert"` tanpa membocorkan detail teknis server, serta tombol `"Coba lagi"` yang memanggil `retry()` (resmi didukung pada tipe `ErrorInfo` Next.js `16.4.1`).
- **Deskripsi Perubahan & Alasan Teknis:**
  - Mengisolasi kegagalan layanan pihak ketiga (`Frankfurter API`) pada batas `<Suspense>` dan komponen `KartuKurs` (*graceful degradation* / kondisi sebagian) sehingga fitur inti katalog proyek tidak terdampak.
  - Memanfaatkan `retry()` resmi Next.js 16.3+ pada `error.tsx` untuk memicu pengambilan ulang data dan rendering ulang segmen katalog saat terjadi galat tak terduga.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Penerapan pola streaming `<Suspense>`, skeleton `loading.tsx` aksesibel, kondisi sebagian (`role="status"`), dan error boundary `error.tsx` (`retry()`) pada Next.js 16.
  - **Kriptografi:** Menjaga pemisahan komponen server-only eksternal (`lib/eksternal/kurs.ts`) agar tidak bocor ke Client Component.
  - **Keamanan Komputasi & Siber:** Mencegah kebocoran *stack trace* dan pesan galat teknis server ke antarmuka pengguna pada `error.tsx` (hanya mencatat `error.digest` di log) serta menjamin ketahanan ketersediaan (*availability*) aplikasi terhadap kegagalan layanan eksternal.

### Tahap 4: Konfigurasi Vitest 5 dan Suite Pengujian Otomatis API & Layanan Eksternal (Bagian 4 & 5)

- **Tanggal / Waktu Interaksi:** 10 Desember 2026, 01:05 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 9 — Bagian 4 & 5: Pengujian Route Handler & Tiruan Layanan Eksternal dengan Vitest)
- **Komponen / Berkas yang Dibuat / Dimodifikasi:**
  - `vitest.config.mts` (Dibuat baru): Konfigurasi Vitest dengan `tsconfigPaths()`, `environment: "node"`, `include: ["tests/**/*.test.ts"]`, `env: loadEnv(mode, process.cwd(), "")`, `fileParallelism: false`, dan `unstubGlobals: true`.
  - `package.json` (Diperbarui): Menambahkan skrip `"test": "vitest"`, `"test:run": "vitest run"`, dan `"db:test": "dotenv -e .env.test -- prisma migrate deploy"`.
  - `tests/api/projects.test.ts` (Dibuat baru — 7 kasus uji): Menguji `GET` dan `POST /api/v1/projects` (200 daftar & paginasi, 200 filter kategori, 400 batas > 50, 201 + header `Location` + `revalidateTag("projects", "max")`, serta `it.each` 400 JSON rusak dan 422 judul/kategori invalid).
  - `tests/api/projects-id.test.ts` (Dibuat baru — 10 kasus uji): Menguji `GET`, `PATCH`, `DELETE /api/v1/projects/{id}` dan `GET /api/v1/projects/{id}/bids` (200/400/404 GET, 200/422 PATCH, 204/404/409 DELETE, serta 200/404 GET bids) dengan argumen `{ params: Promise.resolve({ id }) }` dan verifikasi `revalidateTag`.
  - `tests/eksternal/kurs.test.ts` (Dibuat baru — 5 kasus uji): Menguji `ambilKurs()` dengan `vi.stubGlobal("fetch", ...)` untuk respons valid (termasuk verifikasi query `base=USD` dan `symbols=IDR`), status 503, format JSON berubah, `TimeoutError`, dan `TypeError`.
  - `tests/api/kurs.test.ts` (Dibuat baru — 2 kasus uji): Menguji `GET /api/v1/kurs` dengan `vi.mock("@/lib/eksternal/kurs")` untuk kasus `200` (`Cache-Control: no-store`) dan `503` (`application/problem+json`).
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menambahkan guard keamanan `process.env.DATABASE_URL?.includes("studance_test")` pada `beforeEach` di seluruh uji integrasi Prisma agar basis data pengembangan tidak mungkin terhapus secara tidak sengaja.
  - Menghapus tabel anak `prisma.bid.deleteMany()` sebelum `prisma.project.deleteMany()` guna menghormati konstrain integritas referensial `onDelete: Restrict`.
  - Menambahkan `vi.mock("server-only", () => ({}))` sebelum mengimpor modul yang bergantung pada `lib/prisma.ts` atau `lib/eksternal/kurs.ts` karena kedua modul mengimpor `"server-only"`.
  - Total 24 kasus uji otomatis mencakup seluruh 7 endpoint REST API v1 Studance dan diturunkan langsung dari kontrak `docs/api/openapi.yaml`.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Pengujian otomatis Route Handlers Next.js 16 dengan Vitest 5, isolasi basis data uji `studance_test`, serta *mocking* `next/cache`, `server-only`, dan `fetch` global.
  - **Kriptografi:** Verifikasi integritas relasi `Project`–`Bid` (`409 Conflict`) dan jaminan *graceful fallback* tanpa membocorkan status internal saat layanan eksternal gagal.
  - **Keamanan Komputasi & Siber:** Isolasi ketat antara basis data pengembangan dan basis data uji (`studance_test` guard), pengujian kasus negatif (`400`, `404`, `409`, `422`, `503`), serta verifikasi bahwa uji otomatis tidak menghubungi layanan jaringan pihak ketiga asli.

### Tahap 5: Koleksi Postman v2.1 dan Dokumen Teknis Modul 9 (Bagian H)

- **Tanggal / Waktu Interaksi:** 10 Desember 2026, 01:30 WIB
- **Asisten AI:** Antigravity (Role: Lead Architect & Project Mentor)
- **Kompatibilitas Tugas:** Praktikum Pengembangan Aplikasi Web (Modul 9 — Bagian H: Dokumen Teknis & Koleksi Postman)
- **Komponen / Berkas yang Dibuat:**
  - `docs/api/studance-api-v1.postman_collection.json` (Dibuat baru): Koleksi Postman v2.1 lengkap untuk seluruh 7 endpoint v1 (`Projects`, `Bids`, dan `External` `GET /kurs`) beserta contoh body JSON dan skrip `pm.test` kasus positif & negatif.
  - `docs/praktikum/modul-09.md` (Dibuat baru): Dokumen Teknis Modul 9 lengkap (Bagian 1–7) meliputi profil Frankfurter API, keluaran aktual `curl.exe -i` (`200` & `503`), strategi Cache Components & tabel pengamatan `seed-proj-005`, 3 tangkapan layar kondisi antarmuka (`./image/modul-09/`), tabel 24 kasus uji Vitest + keluaran aktual (`24/24 passed`) + lint OpenAPI + uji mutasi, analisis keputusan teknis, kendala, dan catatan pemanfaatan AI.
- **Korelasi 3 Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Dokumentasi teknis menyeluruh untuk konsumsi layanan eksternal, Cache Components, kondisi antarmuka, pengujian otomatis Vitest, dan koleksi Postman v2.1.
  - **Kriptografi:** Pencatatan batas proteksi variabel lingkungan server (`server-only`) dan integritas relasi data pada pengujian konflik `409`.
  - **Keamanan Komputasi & Siber:** Dokumentasi isolasi cache bersama vs per pengguna, isolasi basis data uji `studance_test`, serta ketahanan aplikasi terhadap kegagalan layanan pihak ketiga (RFC 9457).


---

## Log Riwayat Penggunaan AI — Redesain Antarmuka Bertahap (Fase 1: Fondasi Visual & Atomic UI)

### Tahap 1: Migrasi Tipografi Editorial, Palet Warm Soft-Neumorphism, & Komponen Atomic UI

- **Tanggal & Waktu:** 14 Desember 2026, 23:25 WIB
- **Komponen / Berkas yang Dimodifikasi:**
  - `app/layout.tsx` (Diperbarui): Mengganti Google Sans dengan `Inter` (`--font-inter`) dan `Instrument_Serif` (`--font-editorial`) via `next/font/google`, serta memperbarui warna `themeColor` dan selection ke Obsidian (`#141416`) / Warm Alabaster (`#F7F6F2`).
  - `styles/globals.css` (Diperbarui): Menerapkan sistem token warna Warm Alabaster (`#F7F6F2`), Obsidian (`#141416`), Warm Stone (`#EFECE6`), Cream (`#FBF9F5`), serta aksen Emerald (`#0F9D6E`), Terracotta (`#E05A47`), Ochre (`#D97706`), dan Cobalt (`#2563EB`). Menambahkan utility Soft-Neumorphism (`.neu-raised`, `.neu-inset`, `.neu-floating`, `.neu-pill-dark`, `.neu-surface`, `.neu-card`, `.neu-well`), bola 3D (`.orb-3d-*`), backdrop hero, dan keyframe animasi halus (`floatSlow`, `floatReverse`, `spinSlow`, `fadeSlideUp`) dengan dukungan `prefers-reduced-motion`.
  - `components/ui/Avatar.tsx` (Diperbarui): Menyesuaikan kontras avatar ke tema Obsidian/Emerald/Stone beserta indikator verifikasi `.ac.id` berwarna Emerald (`#0F9D6E`).
  - `components/ui/Badge.tsx` (Diperbarui): Memperbarui varian warna lencana generik (`default`, `success`, `warning`, `danger`, `dark`, `info`, `outline`) ke palet Warm Soft-Neumorphism.
  - `components/ui/ScopeBadge.tsx` (Diperbarui): Menyesuaikan lencana cakupan proyek (`Khusus Internal Kampus` dengan Cobalt `#DBEAFE`/`#2563EB` dan `Terbuka Umum` dengan Emerald `#E6F7F1`/`#0F9D6E`).
  - `components/ui/VerifiedBadge.tsx` (Diperbarui): Menyelaraskan lencana `Verified .ac.id` dengan ikon `BadgeCheck` dan palet Soft Emerald (`#E6F7F1` / `#0F9D6E`).
  - `components/ui/GlassCard.tsx` (Diperbarui): Mengadaptasi kontainer kartu ke permukaan Soft-Neumorphism (`raised`, `surface`, `inset`, `floating`) dengan tetap mempertahankan kompatibilitas API props di seluruh halaman yang sudah ada.
  - `components/ui/FloatingOrbs.tsx` (Dibuat baru): Menyediakan komponen dekoratif `FloatingOrbs`, `Orb3D`, dan `RotatingVerifiedStamp` sesuai referensi desain `design/studance-canvas-reference.jsx`.
  - `components/ui/NeuButton.tsx` (Dibuat baru): Menyediakan tombol kapsul Soft-Neumorphism (`primary`, `surface`, `stone`, `emerald`, `danger`, `ghost`) yang aksesibel dengan keyboard focus ring tegas.
  - `components/ui/index.ts` (Diperbarui): Mengekspor seluruh komponen atomic UI lama dan baru.
  - `eslint.config.mjs` (Diperbarui): Menambahkan `design/**` ke `globalIgnores` agar berkas referensi mockup JSX statis tidak memblokir `npm run lint` kode produksi.
- **Deskripsi Perubahan & Alasan Teknis:**
  - Membangun fondasi visual Fase 1 sesuai `design/studance-canvas-reference.jsx` secara terisolasi tanpa menyentuh `app/api/`, `prisma/`, `lib/crypto/`, `tests/`, maupun logika routing/backend.
  - Menggunakan *self-hosted* `next/font/google` dengan CSS Variables agar bebas permintaan jaringan eksternal ke server font pihak ketiga saat runtime dan bebas *Cumulative Layout Shift (CLS)*.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Implementasi Design System modular berbasis CSS Variables di Tailwind CSS v4, optimasi tipografi `next/font/google`, pemeliharaan kontrak TypeScript komponen UI reusable, dan kepatuhan aksesibilitas WCAG 2.2 AA (`:focus-visible`, `prefers-reduced-motion`, `aria-label`).
  - **Kriptografi:** Menjaga isolasi penuh modul `lib/crypto/` (AES-256-GCM Proposal Vault, HKDF, HMAC-SHA256) tanpa perubahan sedikit pun serta menyiapkan indikator visual identitas terverifikasi `.ac.id`.
  - **Keamanan Komputasi & Siber:** Pemanfaatan `next/font/google` menghilangkan ketergantungan *runtime third-party request* ke Google Fonts (memperkuat privasi pengguna & kompatibilitas CSP ketat), serta menjaga boundary API dan suite pengujian keamanan tetap utuh.


---

## Log Riwayat Penggunaan AI — Redesain Antarmuka Bertahap (Fase 2: Unified Navbar, Unified Account State, & Struktur Routing)

### Tahap 2: Refactor Navigasi Kapsul Tunggal, State Akun Terpadu HS256, & Integrasi Rute Indonesia

- **Tanggal & Waktu:** 14 Desember 2026, 23:40 WIB
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `types/index.ts` (Diperbarui): Menambahkan tipe `AcademicStatus` (`'aktif' | 'sibuk'`), `UnifiedAccountType` (`'guest' | 'user' | 'mahasiswa' | 'admin'`), serta atribut opsional `isAdmin` dan `academicStatus` pada `User`.
  - `lib/session.ts` & `lib/sesi.ts` (Diperbarui): Mempertahankan sesi stateless JWT HS256 dalam cookie `HttpOnly` (`sesi`), memperluas payload dengan `isVerifiedStudent`, `isAdmin`, `academicStatus`, `major`, dan `nim`, serta menambahkan fungsi `perbaruiSession()` dan `resolveAccountType()`.
  - `lib/data.ts`, `app/(auth)/actions.ts`, & `app/actions/verifyStudent.ts` (Diperbarui): Menambahkan dukungan akun terpadu (`user` umum, `mahasiswa` terverifikasi + status `aktif`/`sibuk`, `admin`), Server Action `getSessionAction()`, `toggleAcademicStatusAction()`, serta `demoQuickLoginAction()` untuk 3 akun demo yang dibatasi ketat hanya pada mode development/testing (`process.env.NODE_ENV !== "production"`), tanpa mengubah aturan validasi Zod di `lib/skema.ts`.
  - `contexts/RoleContext.tsx` (Diperbarui): Menyinkronkan state pengguna terpadu di sisi klien langsung dari cookie sesi server (`getSessionAction`), menyediakan state notifikasi dan sakelar `academicStatus` (`aktif`/`sibuk`), serta mempertahankan properti kompatibilitas mundur bagi komponen halaman lama.
  - `components/layout/Navbar.tsx`, `NavbarLinks.tsx`, `NavbarProfileDropdown.tsx`, `NavbarMobileActions.tsx`, `NavbarTabletDrawer.tsx`, `MobileNav.tsx`, & `Footer.tsx` (Refactor penuh):
    - Kiri: Lingkaran hitam ikon `GraduationCap` + teks `Studance` tanpa badge `.ac.id`.
    - Tengah: 6 menu kapsul konsisten (`Beranda`, `Cari Jasa`, `Cari Proyek`, `Cara Kerja`, `Tentang`, dan `Buka Jasa` yang otomatis mengarah ke `/etalase-saya` bagi Mahasiswa Terverifikasi).
    - Kanan: `Masuk` & `Daftar` untuk Guest; ikon `Chat`, `Pesanan`, `Notifikasi` (dengan popover), dan `Avatar Profil` (dengan lencana `🎓` / `Shield` + dropdown menu + sakelar `Aktif`/`Sibuk` khusus Mahasiswa Terverifikasi) saat login.
    - Menghapus toggle Buyer/Seller, indikator kurs di navbar, pill kuning berdiri sendiri, dan tombol duplikat Buka Jasa di kanan.
  - `components/features/auth/LoginForm.tsx` & `RegisterForm.tsx` (Diperbarui): Menyesuaikan UI autentikasi Soft-Neumorphism dan menampilkan 3 tombol akses cepat akun demo hanya saat mode development/testing.
  - `next.config.ts` & Rute Indonesia `app/` (Dibuat / Diintegrasikan): Menyiapkan rute `/beranda`, `/cari-jasa` (& `/cari-jasa/[id]`), `/cari-proyek` (& `/cari-proyek/[id]`), `/posting-proyek`, `/cara-kerja`, `/tentang`, `/buka-jasa`, `/etalase-saya`, `/masuk`, `/daftar`, `/verifikasi-mahasiswa`, `/profil`, `/proyek-saya`, `/pesanan`, `/dompet`, `/chat`, `/notifikasi`, `/bantuan`, dan `/admin`, sembari mempertahankan penuh seluruh rute lama (`/projects`, `/services`, `/about`, `/login`, `/register`, `/profile`, `/auth/verify-student`, `/client/*`) dan sinkronisasi `revalidatePath` pada Server Actions proyek/penawaran.
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menghilangkan dikotomi kaku Buyer/Seller menjadi satu akun terpadu (*Unified Account*) di mana setiap pengguna yang masuk dapat memesan jasa atau memposting proyek, sedangkan pembukaan etalase jasa dan pengajuan proposal mensyaratkan status Mahasiswa Aktif Terverifikasi (`.ac.id`).
  - Membaca sesi melalui Server Action dari Client Provider sehingga tidak memblokir *static shell* Next.js 16 `cacheComponents: true` di `app/layout.tsx`.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Refactor komponen layout App Router Next.js 16, koeksistensi rute Indonesia & legacy tanpa memutus kontrak Cache Components maupun Server Actions, serta validasi formulir Zod v4 yang tetap utuh.
  - **Kriptografi:** Pemeliharaan integritas token sesi JWT HS256 (`jose`) pada cookie `HttpOnly` serta pengikatan pembaruan sesi otomatis saat verifikasi OTP HMAC-SHA256 di `verifyStudentTokenAction` berhasil.
  - **Keamanan Komputasi & Siber:** Pembatasan fitur *quick demo login* hanya di lingkungan non-produksi (`NODE_ENV !== "production"`), penegakan kontrol akses berbasis peran/atribut (RBAC/ABAC) pada `/etalase-saya` dan `/admin`, serta pencegahan komunikasi WebSocket sesuai batasan MVP (menggunakan diskusi pesan berbasis form statis).


---

## Log Riwayat Penggunaan AI — Redesain Antarmuka Bertahap (Fase 3: Halaman Inti Marketplace & Integrasi Data Eksisting)

### Tahap 3: Redesain Beranda Editorial, Katalog/Detail Jasa Request Scope, Bursa Proyek & Sealed Proposal Vault, serta Autentikasi/Verifikasi

- **Tanggal & Waktu:** 14 Desember 2026, 23:52 WIB
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `types/index.ts`, `types/form.ts`, & `lib/mockData.ts` (Diperbarui): Memperkaya model `ServiceOffering` lintas program studi (Psikologi, Ilmu Komunikasi, Sastra Inggris, Ilmu Komputer, Statistika, Film & Televisi) dengan paket Basic/Plus dalam Rupiah penuh, `visualTheme`, `deliverables`, dan ulasan, serta menambahkan field `vaultReceiptHash` pada `FormActionState`.
  - `app/page.tsx`, `components/features/home/HeroSection.tsx`, & `components/features/home/HomeClientCatalog.tsx` (Diperbarui): Merancang ulang Beranda dengan Hero Editorial lintas prodi (`Instrument Serif`), 3D floating orbs + rotating stamp (`FloatingOrbs`), 3 pilar kepercayaan (*Escrow Protection*, *Verified .ac.id & KTM*, *Sealed Proposal Vault*), seksi **Talenta Baru Lintas Prodi** (6 kartu jasa populer), dan seksi **Bursa Proyek Terbaru** (data PostgreSQL via Prisma).
  - `app/services/page.tsx`, `app/jasa-detail/page.tsx`, `components/features/services/ServicesCatalogClient.tsx`, `ServiceCard.tsx`, `ServiceFolioPreview.tsx` (`ServiceThumbnail`), `ServiceDetailClient.tsx`, & `ServiceContactModal.tsx` (Dibuat / Diperbarui):
    - Kartu jasa universal lintas prodi dengan thumbnail tema hangat + bola 3D, badge cakupan & status sibuk kuliah, serta harga penuh Rupiah (`tabular-nums`).
    - Bar pencarian & 5 filter terpadu (kategori lintas prodi, rentang harga, rating, durasi, kampus).
    - Halaman detail jasa dengan pilihan paket Basic / Plus (Prioritas) dan alur **Request Scope pra-checkout** (otomatis mengarahkan Guest ke `/masuk` dengan pesan notice).
  - `app/projects/(catalog)/page.tsx`, `loading.tsx`, `error.tsx`, `app/cari-proyek/loading.tsx`, `error.tsx`, `components/features/projects/ProjectsCatalogClient.tsx`, `PostProjectHeaderButton.tsx`, `ProjectCard.tsx`, & `KartuKurs.tsx` (Dibuat / Diperbarui):
    - Header Bursa Proyek dilengkapi tombol menonjol `+ Posting Proyek`, tetap mempertahankan penuh Next.js 16 Cache Components (`daftarProyekPublik()` + tag `"projects"`), stempel waktu WIB, dan streaming `<KartuKurs />` (Frankfurter API).
  - `app/projects/[id]/actions.ts`, `loading.tsx`, `error.tsx`, `app/cari-proyek/[id]/loading.tsx`, `error.tsx`, `components/features/projects/ProjectDetailClient.tsx`, & `ProjectBidsPanel.tsx` (Diperbarui):
    - Mengintegrasikan `Sealed Proposal Vault` langsung pada halaman detail proyek dengan modul kriptografi eksisting (`sealProposal` AES-256-GCM + HKDF RFC 5869 + AAD `proyek:<id>|student:<id>` di `lib/crypto/proposal-vault.ts` dan `calculateDocumentHash` SHA-256 di `lib/crypto/document-signer.ts`) sebelum menyimpan penawaran melalui transaksi atomik Prisma `$transaction` (`Bid.create` + `Project.bidsCount` increment) serta menampilkan tanda terima `sha256:...` kepada mahasiswa.
    - Mempertahankan penuh aksi CRUD penawaran (`ubahPenawaran` dan `batalkanPenawaran`).
  - `app/client/projects/create/page.tsx` & `components/features/client/CreateProjectForm.tsx` (Diperbarui): Merancang ulang formulir `/posting-proyek` bergaya Soft-Neumorphism (pilihan `Terbuka Umum` vs `Internal Kampus` + info deposit Mock Escrow) yang tetap terhubung ke Server Action `simpanProyek` dan validasi Zod `skemaProyek`.
  - `components/features/auth/RegisterForm.tsx`, `VerifyStudentWizard.tsx`, & `app/(auth)/auth/verify-student/page.tsx` (Diperbarui): Merancang ulang halaman `/daftar` dan `/verifikasi-mahasiswa` (3 langkah input akademik `.ac.id` -> verifikasi 6-digit OTP HMAC-SHA256 -> aktivasi status Mahasiswa Terverifikasi) dengan tetap memakai Server Actions di `app/(auth)/actions.ts` dan `app/actions/verifyStudent.ts`.
- **Deskripsi Perubahan & Alasan Teknis:**
  - Seluruh halaman inti marketplace kini selaras secara visual dan UX dengan `design/studance-canvas-reference.jsx` tanpa menghapus atau merusak lapisan persistensi Prisma, Cache Components, error/loading boundaries, validasi Zod `lib/skema.ts`, maupun modul kriptografi `lib/crypto/`.
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Integrasi desain Editorial Soft-Neumorphism dengan Server Components, Cache Components (`"use cache"`), `<Suspense>` streaming, Server Actions (`useActionState`), dan transaksi atomik Prisma PostgreSQL.
  - **Kriptografi:** Koneksi end-to-end antara formulir UI *Sealed Proposal Vault* dengan `sealProposal()` (AES-256-GCM + HKDF-SHA256 + AAD + Unicode NFC allowlist) dan `calculateDocumentHash()` (SHA-256 receipt), serta wizard OTP kampus berbasis HMAC-SHA256.
  - **Keamanan Komputasi & Siber:** Penegakan *fail-closed* akses pengajuan proposal hanya untuk Mahasiswa Aktif Terverifikasi (`.ac.id`), pengalihan Guest ke `/masuk` sebelum Request Scope atau Posting Proyek, serta pemeliharaan error boundary yang aman tanpa kebocoran *stack trace*.


---

## Log Riwayat Penggunaan AI — Redesain Antarmuka Bertahap (Fase 4: Halaman Sekunder Lengkap & Verifikasi Build Produksi)

### Tahap 4: Penyelesaian 12 Halaman Sekunder App Router & Validasi Produksi End-to-End

- **Tanggal & Waktu:** 15 Desember 2026, 00:00 WIB
- **Komponen / Berkas yang Dimodifikasi & Dibuat:**
  - `app/cara-kerja/page.tsx` (Diverifikasi): Menyajikan 3 alur utama Studance (*Request Scope Pra-Checkout*, *Buka Jasa Verified & Sakelar Aktif/Sibuk*, serta *Posting Proyek, Sealed Proposal Vault, & Rekening Bersama*).
  - `app/tentang/page.tsx` & `app/about/page.tsx` (Diverifikasi): Menyajikan latar belakang bisnis Studance beserta 4 pilar strategis (*SDGs 4 & SDGs 8*, *Industri 4.0*, *Kampus Berdampak*, *Asta Cita*).
  - `app/buka-jasa/page.tsx` (Diverifikasi): Landing edukasi untuk Guest/User Umum dan pengalihan otomatis `router.replace('/etalase-saya')` bagi Mahasiswa Terverifikasi.
  - `app/pesanan/page.tsx` (Diperbarui penuh): Menyediakan 2 tab wajib (`Sebagai Klien (Pembeli)` dengan fitur buka Order Workspace, ACC & Cairkan Mock Escrow, diskusi chat, dan ajukan komplain; serta `Sebagai Penyedia Jasa` dengan empty state ajakan verifikasi `.ac.id` bagi User Umum dan manajemen Terima/Tolak Scope + Submit Deliverable bagi Mahasiswa Terverifikasi).
  - `app/etalase-saya/page.tsx` (Diperbarui penuh): Menyediakan pengelolaan listing jasa (Jeda/Aktifkan/Hapus), tombol sakelar `🟢 Status: Aktif` / `🔴 Status: Sibuk`, serta **Live Service Studio** tersemat lengkap dengan **Live Preview Kartu** (`ServiceCard`).
  - `app/dompet/page.tsx` (Diperbarui penuh): Menampilkan 3 kartu metrik (*Saldo Aktif*, *Dana Tertahan di Escrow*, *Saldo Refund Klien*), formulir simulasi *Withdraw* (Mock Escrow), serta riwayat mutasi dengan filter kategori.
  - `app/chat/page.tsx` (Diperbarui penuh): Ruang diskusi 2-panel berbasis formulir statis (tanpa WebSocket sesuai larangan MVP `AGENTS.md`) dengan peringatan keamanan Escrow.
  - `app/notifikasi/page.tsx` (Diverifikasi): Daftar notifikasi terhubung ke `RoleContext` dengan aksi *Tandai Semua Dibaca*.
  - `app/profil/page.tsx` & `app/profile/page.tsx` (Diperbarui penuh): Header identitas terpadu, sakelar status akademik mahasiswa, formulir edit profil, serta galeri sampel karya terverifikasi SHA-256.
  - `app/proyek-saya/page.tsx` & `components/features/projects/ProyekSayaClient.tsx` (Dibuat / Diperbarui): Halaman Server Component yang mengambil proyek dan penawaran riil dari PostgreSQL via Prisma untuk 2 tab (`Proyek yang Diposting` beserta aksi CRUD status/hapus dan `Proyek yang Dilamar` beserta pratinjau digest `sha256:...`).
  - `app/bantuan/page.tsx` (Diperbarui penuh): Formulir tiket mediasi sengketa dengan prefill `?orderId=...` dari halaman Pesanan, FAQ, dan riwayat tiket dalam `<Suspense>`.
  - `app/admin/page.tsx` (Diperbarui penuh): Panel manajemen 3 tab (*Pengguna & Verifikasi*, *Moderasi Jasa*, *Tiket Komplain & Escrow*) yang dilindungi pengecekan RBAC `accountType === 'admin'`.
  - `contexts/RoleContext.tsx` & `app/projects/layout.tsx` (Diperbarui): Mengisolasi pemanggilan `usePathname()` ke dalam komponen pengamat `SessionPathWatcher` di balik `<Suspense>` serta menyelaraskan warna latar layout proyek ke `#F7F6F2` agar seluruh 53 halaman prerender Cache Components lulus `next build` tanpa hambatan.
- **Deskripsi Perubahan & Alasan Teknis:**
  - Memastikan seluruh tautan pada Unified Navbar, MobileNav, Footer, dan Avatar Profile Dropdown memiliki halaman tujuan yang fungsional, responsif, bebas *dead link*, dan lulus build produksi Next.js 16 (`output: "standalone"` + `cacheComponents: true` -> **53/53 halaman berhasil dibangun**, `npx tsc --noEmit` 0 galat, `npm run lint` 0 galat, dan Vitest 24/24 lulus).
- **Korelasi Mata Kuliah:**
  - **Pengembangan Aplikasi Web:** Penyelesaian seluruh rute App Router Next.js 16, pembungkusan `useSearchParams()` dengan `<Suspense>` agar kompatibel penuh dengan prerendering Cache Components saat `next build`, serta pemeliharaan suite uji Vitest.
  - **Kriptografi:** Konsistensi tampilan tanda terima hash SHA-256 pada halaman `/proyek-saya` dan status verifikasi `.ac.id` HMAC-SHA256 lintas halaman.
  - **Keamanan Komputasi & Siber:** Penegakan kontrol akses RBAC *fail-closed* pada `/admin` dan `/etalase-saya`, kepatuhan penuh pada batasan MVP (simulasi Mock Escrow di `/dompet` & `/pesanan`, diskusi berbasis form statis tanpa WebSocket di `/chat`).


---

### 2026-12-18 07:15 WIB — Pembersihan Dead Code & Konsolidasi Rute Duplikat
- **Komponen / Berkas yang Dimodifikasi:**
  - Dihapus (15 file orphan): `app/projects/actions.ts`, `components/features/home/CatalogResults.tsx`, `components/features/home/ScopeFilterBar.tsx`, `components/features/profile/ProfileHeaderCard.tsx`, `components/features/projects/ProjectActionCard.tsx`, `components/features/projects/ProjectMainCard.tsx`, `components/features/projects/ProposalModal.tsx`, `components/features/services/ServiceSidebarCards.tsx`, `components/layout/NavbarSearchBar.tsx`, `components/ui/index.ts`, `hooks/index.ts`, `lib/serverData.ts`, `lib/sesi.ts`, `lib/status-form.ts`, `lib/validations/project.tsx`.
  - Direfactor (10 rute redirect + 1 kanonikal + 1 context): `app/(auth)/login/page.tsx` → `/masuk`, `app/(auth)/register/page.tsx` → `/daftar`, `app/(auth)/auth/verify-student/page.tsx` → `/verifikasi-mahasiswa`, `app/about/page.tsx` → `/tentang`, `app/profile/page.tsx` → `/profil`, `app/services/page.tsx` → `/cari-jasa`, `app/services/[id]/page.tsx` → `/cari-jasa/[id]` (implementasi dipindahkan ke `app/cari-jasa/[id]/page.tsx`), `app/jasa-detail/page.tsx` → `/cari-jasa`, `app/client/dashboard/page.tsx` → `/pesanan`, `app/client/projects/create/page.tsx` → `/posting-proyek`, serta penghapusan `toggleRole`/`setActiveRole`/`legacyRole` di `contexts/RoleContext.tsx`.
- **Deskripsi Perubahan & Alasan Teknis:** Menghapus kode mati dan duplikasi rute agar codebase selaras dengan arsitektur Unified Account dan rute kanonikal bahasa Indonesia tanpa menyentuh zona dilindungi 3 mata kuliah.
- **Korelasi Mata Kuliah:** Pengembangan Aplikasi Web (struktur rute App Router & kebersihan kode), Kriptografi (menjaga integritas `lib/crypto/**`), Keamanan Siber (menjaga `lib/session.ts`, `proxy.ts`, `security/**`).

## 2026-12-18 13:37 WIB — Konfigurasi Better Auth & Skema Prisma (Modul 10 Bagian 1)
- **Komponen / Berkas yang Dimodifikasi:**
  - `.env.example` (penambahan `BETTER_AUTH_SECRET=` dan `BETTER_AUTH_URL=`)
  - `README.md` (pencatatan `better-auth@1.7.30`)
  - `lib/auth.ts` (konfigurasi `betterAuth` + `prismaAdapter` + `nextCookies()`)
  - `app/api/auth/[...all]/route.ts` (handler `GET` & `POST` via `toNextJsHandler(auth)`)
  - `prisma/schema.prisma` (penambahan model `User`, `Session`, `Account`, `Verification` serta relasi opsional `pemilikId`/`pemilik` pada `Project`)
  - `prisma/jadikan-admin.ts` (skrip CLI penetapan peran `PENGGUNA` | `MAHASISWA` | `ADMIN`)
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menyiapkan fondasi autentikasi email/kata sandi dengan `better-auth@1.7.30` yang terhubung ke PostgreSQL melalui Prisma adapter.
  - Mengunci `user.additionalFields.role` dengan `input: false` dan nilai bawaan `"PENGGUNA"` untuk mencegah eskalasi hak akses (*privilege escalation*) dari API/formulir registrasi publik.
  - Menambahkan relasi pemilik opsional (`pemilikId`) pada `Project` agar kompatibel dengan data seed lama.
- **Korelasi Mata Kuliah:**
  - **Web:** Integrasi Auth App Router (`toNextJsHandler`, `nextCookies`) dan pemodelan relasi Prisma.
  - **Kripto:** Pengelolaan rahasia `BETTER_AUTH_SECRET` untuk penandatanganan sesi/token.
  - **Keamanan Siber:** Pencegahan *Mass Assignment* / *Privilege Escalation* (`input: false` pada `role`) serta kontrol perubahan peran hanya melalui skrip server lokal (`prisma/jadikan-admin.ts`).

## 2026-12-18 13:45 WIB — Otorisasi RBAC, DAL, Proteksi Halaman, Server Actions & API v1 (Modul 10 Bagian 2, 3, 4)
- **Komponen / Berkas yang Dimodifikasi:**
  - `lib/otorisasi.ts` (matriks akses `IZIN`, helper `boleh()`, dan `cakupanProyek()`)
  - `lib/dal.ts` (Data Access Layer dengan `ambilSesi` dan `sesiWajib()`)
  - `proxy.ts` (pengalihan optimistik menggunakan `getSessionCookie` pada rute privat)
  - `lib/layanan/projects.ts` (penambahan `daftarProyekMilik`, `buatProyekMilik`, `ubahProyekMilik`, `hapusProyekMilik`)
  - `app/(auth)/actions.ts` (migrasi ke `auth.api.signInEmail`, `signUpEmail`, `signOut`, pesan galat netral, `redirect()` di luar `try...catch`)
  - `app/client/projects/actions.ts` (penegakan `ambilSesi()`, `boleh(p, "project:buat")`, dan helper kepemilikan)
  - `app/proyek-saya/page.tsx` (proteksi `sesiWajib()` dan `daftarProyekMilik()`)
  - `app/admin/page.tsx` & `app/admin/AdminClient.tsx` (proteksi `sesiWajib()` dan `boleh(p, "pengguna:lihat")` di dalam `<Suspense>`)
  - `app/api/v1/projects/route.ts` (proteksi `POST` dengan `401`/`403` dan `pemilikId` dari sesi)
  - `app/api/v1/projects/[id]/route.ts` (proteksi `PATCH` dan `DELETE` berbasis `cakupanProyek(p)`)
  - `app/api/v1/projects/[id]/bids/route.ts` (proteksi `GET` berbasis `cakupanProyek(p)`)
  - `app/api/v1/pengguna/route.ts` (endpoint baru `GET` khusus `ADMIN` dengan DTO minimal)
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menerapkan kontrol akses *deny by default* dan *least privilege* pada seluruh lapisan (Proxy optimistik, DAL, Server Components, Server Actions, dan REST API v1).
  - Mencegah IDOR (*Insecure Direct Object Reference*) dengan menyaring mutasi/kueri melalui `cakupanProyek(p)` dan mengembalikan `404` saat objek bukan milik pengguna.
- **Korelasi Mata Kuliah:**
  - **Web:** Data Access Layer (`cache`), Next.js 16 `proxy.ts`, Server Actions, dan Route Handlers v1.
  - **Kripto:** Validasi sesi terautentikasi melalui Better Auth.
  - **Keamanan Siber:** Mitigasi OWASP Broken Access Control (A01), IDOR, Mass Assignment, dan Information Disclosure (DTO minimal & pesan login netral).

## 2026-12-18 13:55 WIB — Uji Akses Tidak Sah dengan Vitest (Modul 10 Bagian 5)
- **Komponen / Berkas yang Dimodifikasi:**
  - `tests/data-uji.ts` (fixture pengguna sintetis `A`, `B`, `MHS`, `ADMIN` dan `buatDataUji()` dengan guard `studance_test`)
  - `tests/api/projects.test.ts` (mock `server-only` & `@/lib/dal`, setel `ambilSesi` ke `ADMIN` pada `beforeEach`)
  - `tests/api/projects-id.test.ts` (mock `server-only` & `@/lib/dal`, setel `ambilSesi` ke `ADMIN` pada `beforeEach`)
  - `tests/api/akses-proyek.test.ts` (13 kasus uji kontrol akses & IDOR pada `PATCH/DELETE /api/v1/projects/{id}` dan `GET /api/v1/pengguna`)
  - `tests/aksi/akses-proyek-aksi.test.ts` (3 kasus uji kontrol akses & IDOR langsung pada Server Action `hapusProyek`)
- **Deskripsi Perubahan & Alasan Teknis:**
  - Memastikan setiap rute API v1 dan Server Action mutasi proyek teruji terhadap skenario tanpa sesi (`401`), IDOR lintas pengguna (`404` / ditolak), eskalasi peran (`403`), serta akses sah pemilik dan `ADMIN`.
- **Korelasi Mata Kuliah:**
  - **Web:** Pengujian integrasi Route Handler & Server Action menggunakan Vitest.
  - **Kripto:** —
  - **Keamanan Siber:** Verifikasi otomatis kontrol akses (*Broken Access Control* / IDOR) pada basis data terisolasi `studance_test`.

## 2026-12-18 14:02 WIB — Perbaikan Tes Projects & Penyusunan Dokumen Teknis Modul 10
- **Komponen / Berkas yang Dimodifikasi:**
  - `tests/api/projects.test.ts` (menambahkan `prisma.user.upsert` untuk akun `ADMIN` pada `beforeEach` agar tidak terkena `Project_pemilikId_fkey`)
  - `docs/keamanan.md` (rujukan Matriks Akses Studance lintas Modul 10–12)
  - `docs/praktikum/modul-10.md` (Dokumen Teknis Modul 10 lengkap sesuai kerangka resmi Bagian H)
- **Deskripsi Perubahan & Alasan Teknis:**
  - Menyelesaikan kendala *foreign key constraint* pada tes `POST /api/v1/projects` dan mendokumentasikan seluruh arsitektur autentikasi, otorisasi, serta bukti uji akses tidak sah.
- **Korelasi Mata Kuliah:**
  - **Web / Kripto / Keamanan Siber:** Dokumentasi teknis terintegrasi Modul 10.

## 2026-12-18 16:46 WIB — Modul 11: Laboratorium Keamanan Aplikasi Web (OWASP Top 10:2025)
- **Komponen / Berkas yang Dimodifikasi:**
  - `lib/log-keamanan.ts` (baru)
  - `tests/api/project-idor.test.ts` (baru)
  - `scripts/cek-header.mjs` (baru)
  - `app/api/v1/projects/[id]/route.ts` (mitigasi A01 IDOR + log `akses_ditolak`)
  - `app/api/v1/projects/route.ts` (mitigasi A05 SQL Injection via Zod + `prisma.project.findMany`)
  - `components/features/projects/ProjectDetailClient.tsx` (mitigasi A05 Stored XSS via JSX escaping)
  - `next.config.ts` (mitigasi A02 `poweredByHeader: false`, CSP statis, & security headers)
  - `lib/auth.ts` (mitigasi A07 `rateLimit` `/sign-in/email` & A09 `hooks.after` `login_gagal`)
  - `docs/keamanan.md` (penambahan Tabel Risiko dan Bukti Keamanan)
  - `docs/praktikum/modul-11.md` (baru, laporan teknis Modul 11)
- **Deskripsi Perubahan & Alasan Teknis:** Melakukan reproduksi terkontrol dan mitigasi kerentanan A01, A05, A02, A03, A07, dan A09 pada aplikasi Studance beserta dokumentasi bukti sebelum/sesudah dan uji unit terisolasi.
- **Korelasi Mata Kuliah:** Keamanan Komputasi & Siber (OWASP Top 10:2025, Security Headers, Rate Limiting, Security Logging) & Pengembangan Aplikasi Web (Next.js App Router, Prisma ORM, Zod, Vitest).


## 2026-12-25 00:00–03:20 WIB — Refactor Arsitektur Studance v2 (Fase 4, Fase 5, & Fase 6)
- **Alat / Model:** Gemini (Antigravity IDE)
- **Tujuan & Ringkasan Prompt:** Menyelaraskan seluruh kode, skema basis data, autentikasi, kriptografi, API, antarmuka kanonikal Bahasa Indonesia, dan pengujian otomatis ke arsitektur Studance v2 (`docs/kebutuhan.md`, `docs/arsitektur.md`, `KEPUTUSAN.md` `ADR-01`–`ADR-06`).
- **Bagian Kode / Berkas yang Terdampak:**
  - **Fase 4 (Skema & Kontrak):** `prisma/schema.prisma`, `prisma/migrations/20261224155549_init_studance_v2/`, `docs/api/openapi.yaml`, `docs/api/index.html`, `docs/kebutuhan.md`, `docs/arsitektur.md`, `docs/keterlacakan.md`, `KEPUTUSAN.md`.
  - **Fase 5 (`5.1`–`5.6`):**
    - `5.1`: Pembersihan rute duplikat & kode legacy (`app/(auth)/`, `app/services/`, `app/projects/`, `contexts/RoleContext.tsx`, `lib/mockData.ts`, `lib/session.ts`, `lib/data.ts`, modul `kurs`, SVG bawaan Next.js).
    - `5.2`: Fondasi `lib/db.ts`, `lib/api/problem.ts` (RFC 9457), `lib/crypto/` (HKDF 4 purpose, AES-256-GCM, OTP HMAC-SHA256, Ed25519), `security/runtime/` (audit log berantai, file validator magic bytes, rate limiter), `lib/auth/` (`@node-rs/argon2` + guards), `prisma/seed.ts`.
    - `5.3`: Validasi Zod 4 (`lib/validations/*`), Buku Besar Proteksi Dana (`lib/ledger/index.ts`), Shared DAL (`lib/dal/*`).
    - `5.4`: 17 Route Handler (`/api/auth/[...all]` & 7 kelompok `/api/v1/**`).
    - `5.5A`–`5.5D`: Refactor seluruh rute UI kanonikal Bahasa Indonesia (`/`, `/masuk`, `/daftar`, `/verifikasi-mahasiswa`, `/cari-jasa`, `/buka-jasa`, `/etalase-saya`, `/cari-proyek`, `/posting-proyek`, `/proyek-saya`, `/chat`, `/pesanan`, `/dompet`, `/profil`, `/admin`, `/notifikasi`) dan `prisma/jadikan-admin.ts`.
    - `5.6`: Penghapusan `.next/`, 4 lib legacy (`prisma.ts`, `dal.ts`, `otorisasi.ts`, `skema.ts`), penggantian `tests/` lama dengan 3 suite uji v2, serta penyesuaian `cacheComponents` (`<Suspense>` & `instant = false`).
  - **Fase 6 (`6.1`–`6.3`):**
    - `6.1`: 4 suite uji integrasi (`tests/integration/*`), pembaruan `security/access-test.md` (21 negatif : 8 positif), dan sinkronisasi bukti di `docs/keterlacakan.md`.
    - `6.2`: Penghapusan 15 file yatim, hardening `proxy.ts` (9 rute privat), `Dockerfile` (`node:24-alpine`), `compose.yaml` (`127.0.0.1`), dan *secret scan* bersih.
    - `6.3`: Sinkronisasi `README.md`, `AI_LOG.md`, pembuatan `.agents/context/timeline.md`, dan penambahan aturan wajib pembaruan timeline di `AGENTS.md`.
- **Korelasi Mata Kuliah:** PAW (`052355` — Next.js 16, Prisma 7, DAL, REST API RFC 9457, Server Actions, UI responsif-aksesibel), Kriptografi (`052357` — Argon2id, HKDF-SHA256, AES-256-GCM + AAD, OTP HMAC-SHA256, Ed25519 + `revokedKeyIds`, hash-chained audit log), Keamanan Siber (`052353` — RBAC/ABAC, Anti-IDOR, magic bytes, rate limiter, hardening container & isolasi port `127.0.0.1`).
- **Verifikasi yang Dilakukan (Node `v24.24.0`):**
  - `npm run db:test` → migrasi `20261224155549_init_studance_v2` sukses pada `studance_test` (`exit code 0`).
  - `npx tsc --noEmit` → `exit code 0` (`0` error global).
  - `npx vitest run` → `7/7` file test lulus, `41/41` skenario lulus (`exit code 0`).
  - `npm run build` → Next.js 16.5.1 Turbopack sukses, `32/32` halaman selesai di-generate (`exit code 0`).
  - `git grep` secret scan → `0` temuan kunci privat / token API di file ter-track Git.

## 2026-12-25 14:26–14:55 WIB — Tugas 3 Kriptografi (Langkah K-1 s.d. K-4, Milestone `crypto-v0.3`)
- **Alat / Model:** Gemini (Antigravity IDE)
- **Tujuan & Ringkasan Prompt:** Mengimplementasikan siklus hidup kunci `Ed25519` (`ACTIVE`/`DEACTIVATED`/`REVOKED`, `fingerprintSha256`, `revokedSince`), mengintegrasikannya ke Validasi, Shared DAL, REST API publik `GET /api/v1/portofolio/keys`, panel `/admin`, modal verifikasi portofolio, suite pengujian unit/vektor RFC 8032/integrasi, serta dokumentasi `lib/crypto/README.md` dan `KEPUTUSAN.md` (`ADR-07`).
- **Bagian Kode / Berkas yang Terdampak:**
  - **K-1:** `prisma/schema.prisma`, `prisma/migrations/20261225072736_add_signing_key_lifecycle/migration.sql`, `lib/crypto/key-lifecycle.ts`, `lib/crypto/signature.ts`, `prisma/seed.ts`.
  - **K-2:** `lib/validations/admin.ts`, `security/runtime/audit-logger.ts`, `lib/dal/{admin,pesanan,portofolio}.ts`, `app/api/v1/portofolio/keys/route.ts`, `app/admin/{page,actions,AdminClient}.tsx`, `components/features/portofolio/PortfolioVerifyModal.tsx`.
  - **K-3:** `tests/crypto/key-lifecycle.test.ts` (`4` tes), `tests/integration/key-lifecycle-admin.test.ts` (`6` tes), `tests/integration/pesanan-ed25519.test.ts` (ditambah `[ED25519-NEG-04]`).
  - **K-4:** `lib/crypto/README.md`, `KEPUTUSAN.md` (`ADR-07`), `README.md`, `AI_LOG.md`, `.agents/context/timeline.md`.
- **Korelasi Mata Kuliah:** Kriptografi (`052357` — Ed25519 RFC 8032, siklus hidup kunci, fingerprint SPKI SHA-256, evaluasi berbasis jam server `revokedSince`, transparansi kunci publik), PAW (`052355` — REST API publik `/api/v1/portofolio/keys`, Server Actions `/admin`, UI modal verifikasi), Keamanan Siber (`052353` — RBAC Admin, *fail-closed revocation*, *rate limiting*, audit log berantai `crypto.key_rotated`/`crypto.key_revoked`).
- **Verifikasi yang Dilakukan (Node `v24.24.0`):**
  - `npx tsc --noEmit` → `exit code 0` (`0` error).
  - `npx vitest run` → `9/9` file lulus, `52/52` tes lulus.
  - `npm run test:crypto` → regresi T1–T2 lulus (`exit code 0`).
  - `npm run build` → Next.js 16.5.1 Turbopack sukses (`33/33` halaman).

## 2026-12-25 15:58–16:35 WIB — Tugas 3 PAW (Langkah P-1 s.d. P-5, Milestone `v0.3`)
- **Alat / Model:** Gemini (Antigravity IDE)
- **Tujuan & Ringkasan Prompt:** Menyelesaikan seluruh rangkaian Tugas 3 Pengembangan Aplikasi Web: validasi environment fail-fast, proteksi CSRF Same-Origin, adapter email transaksional/sandbox dengan fallback halus, 5 kondisi UI (`loading.tsx`, `error.tsx`, kosong, galat, sebagian), caching katalog publik `"use cache"` + `cacheTag`, perluasan suite uji Vitest (termasuk `jsdom` & mock `fetch`), suite E2E Playwright dari `studance_test` bersih, Dependabot, audit dependensi, serta sinkronisasi OpenAPI 3.1 dan dokumentasi keamanan.
- **Bagian Kode / Berkas yang Terdampak:**
  - **P-1:** `lib/env.ts`, `lib/api/origin.ts`, `lib/eksternal/email.ts`, `lib/dal/{verifikasi,pesanan}.ts`, `app/api/v1/**` (12 file / 14 handler mutasi), `.env.example`.
  - **P-2:** `lib/api/client-error.ts`, `lib/dal/jasa-cache.ts`, `components/features/{auth/VerifyStudentWizard,dompet/DompetClient,services/ServiceDetailClient,pesanan/PesananWorkspace}.tsx`, `app/{verifikasi-mahasiswa,cari-jasa}/page.tsx`, `app/{cari-jasa,cari-jasa/[id],pesanan,dompet,profil}/{loading,error}.tsx`, `app/api/v1/jasa/{route,[id]/route}.ts`, `app/etalase-saya/actions.ts`.
  - **P-3:** `package.json`, `vitest.config.mts`, `tests/eksternal/email.test.ts`, `tests/security/env-and-origin.test.ts`, `tests/integration/api-endpoints.test.ts`, `tests/components/{client-error.test.ts,login-form.test.tsx}`.
  - **P-4:** `package.json`, `.gitignore`, `playwright.config.ts`, `e2e/{global-setup.ts,auth.setup.ts,alur-inti.spec.ts,akses.spec.ts,keamanan.spec.ts}`.
  - **P-5:** `.github/dependabot.yml`, `docs/bukti/audit-v0.3.txt`, `docs/api/{openapi.yaml,index.html}`, `docs/keamanan.md`, `README.md`, `AI_LOG.md`, `.agents/context/timeline.md`.
- **Korelasi Mata Kuliah:** PAW (`052355` — env validation, external email integration, 5 UI states, `"use cache"`, Vitest + React Testing Library + Playwright E2E, OpenAPI 3.1), Kriptografi (`052357` — OTP HMAC-SHA256 tidak diekspos di produksi, transparansi registri kunci `Ed25519` di OpenAPI), Keamanan Siber (`052353` — CSRF Same-Origin, anti-IDOR, security headers, anti-XSS, Dependabot A03, audit tanda tangan paket, RFC 9457).
- **Verifikasi yang Dilakukan (Node `v24.24.0`):**
  - `npx tsc --noEmit` → `exit code 0` (`0` error).
  - `npm run test:run` → `14/14` file uji lulus, `85/85` tes lulus.
  - `npx playwright test` → `12/12` tes lulus (dari reset + seed `studance_test`).
  - `npx @redocly/cli lint docs/api/openapi.yaml` → valid (`exit code 0`) & rebuild `docs/api/index.html` sukses.
  - `npm audit --omit=dev --audit-level=high` → `4 high` transitif `prisma` (didokumentasikan di `docs/bukti/audit-v0.3.txt` tanpa `--force`); `npm audit signatures` → `614` paket terverifikasi (`exit code 0`).

## 2026-12-25 18:00–20:55 WIB — Tugas 3 Keamanan Komputasi & Siber (Langkah S-1 s.d. S-6, Milestone `sec-0.3`)
- **Alat / Model:** Gemini (Antigravity IDE)
- **Tujuan & Ringkasan Prompt:** Menyelesaikan seluruh rangkaian Tugas 3 KKS: segmentasi jaringan dengan reverse proxy Caddy 2 (TLS 1.3 + HSTS + log JSON), pemisahan `compose.dev.yaml`, jembatan Docker `/run/secrets/*`, klasifikasi data UU PDP, role PostgreSQL *least privilege*, pemindaian `gitleaks git`, backup/restore terenkripsi `age`, stack logging Alloy + Loki + Grafana (`DET-01..04` + simulasi TP/FP), tata kelola IR/BCP/4 playbook/tabletop + AAR, serta pembaruan evaluasi sebelum–sesudah pada `security/risk-register.md`.
- **Bagian Kode / Berkas yang Terdampak:**
  - **S-1:** `Caddyfile`, `compose.yaml`, `compose.dev.yaml`, `Dockerfile`, `.gitignore`, `.dockerignore`, `lib/{env.ts,db.ts,auth/index.ts}`, `tests/security/env-and-origin.test.ts`, `security/{scan-before.txt,scan-after.txt,tls-check.txt,firewall-rules.md}`.
  - **S-2:** `security/{data-classification.md,secrets.md,gitleaks.json,backup-restore.md,config/postgres-least-privilege.sql}`, `scripts/backup-studance.sh`, `.gitignore`.
  - **S-3:** `security/runtime/audit-logger.ts`, `lib/auth/{index,guards}.ts`, `lib/api/origin.ts`, `lib/dal/{verifikasi,dompet}.ts`, `security/monitoring/{config.alloy,loki-config.yml,provisioning/**}`, `compose.monitoring.yaml`.
  - **S-4:** `security/detection/{det-01..04*.yml,simulate-alerts.sh,alert-evidence.txt,alert-analysis.md}`, `security/monitoring/provisioning/alerting/studance-rules.yml`, `security/monitoring/config.alloy`.
  - **S-5:** `security/{ir-plan.md,bcp.md,tabletop-report.md}`, `security/playbooks/PB-01..04*.md`.
  - **S-6:** `security/risk-register.md`, `README.md`, `AI_LOG.md`, `.agents/context/timeline.md`.
- **Korelasi Mata Kuliah:** Keamanan Siber (`052353` — segmentasi jaringan & TLS 1.3, UU PDP, *least privilege* DB & container, `gitleaks`, backup `age`, Alloy/Loki/Grafana, deteksi Sigma/LogQL, IR/BCP/Playbook/Tabletop NIST SP 800-61r3/34/84), PAW (`052355` — jembatan `lib/env.ts` & `lib/db.ts` Docker secrets, instrumentasi Route Handler/DAL), Kriptografi (`052357` — enkripsi backup `age`, rotasi/pencabutan kunci `Ed25519` pada `PB-02`).
- **Verifikasi yang Dilakukan (Node `v24.24.0` & Ubuntu WSL):**
  - Uji S-1: `proxy -> db:5432` terisolasi (`nc: bad address`), port `3000`/`5432` refused, TLS 1.3 OK (`Verify return code: 0`), TLS 1.1 ditolak, HSTS & redirect `308` aktif.
  - Uji S-2: `gitleaks git` (51 commit: `0` secret asli, `2` *false positive* nama env), `studance_runtime` ditolak `CREATE`/`DROP TABLE`, restore `age` `292 ms` dengan hash `storage/` & jumlah baris cocok.
  - Uji S-4: Grafana memuat `5` alert rule (`0` error); Loki LogQL mencatat `DET-02=5`, `DET-03=30`, `DET-01=5` (tertahan *rate limiter* Better Auth `429`), `DET-04a`/`04b` terpisah.
  - Verifikasi akhir S-6: `npx tsc --noEmit` (`0` error), `npm run test:run` (`14/14` file, `86/86` tes lulus), dan `git ls-files` untuk berkas sensitif bersih.

## 2026-12-25 22:20–22:55 WIB — Praktikum Modul 12 PAW (Langkah M12-1 s.d. M12-3, Branch `praktikum/modul-12`)
- **Alat / Model:** Gemini (Antigravity IDE)
- **Tujuan & Ringkasan Prompt:** Menyiapkan Vitest 2-project (`unit` & `integrasi`), memasang `@vitest/coverage-v8` dengan ambang root (`lines: 70`, `branches: 60`), membuat safety guard `tests/setup-integrasi.ts` & `.env.test.example`, menambah unit test matriks akses + mocking Server Action (`tests/security/server-action-and-access.test.ts`), mengeksekusi 2 *mutation test* satu per satu lalu memulihkan bersih, menjalankan Playwright E2E + mengambil tangkapan layar laporan HTML, merekam `docs/bukti/audit-modul-12.txt`, serta menyusun `docs/praktikum/modul-12.md`.
- **Bagian Kode / Berkas yang Terdampak:** `vitest.config.mts`, `package.json`, `package-lock.json`, `.gitignore`, `.env.test.example`, `tests/setup-integrasi.ts`, `tests/security/server-action-and-access.test.ts`, `docs/bukti/audit-modul-12.txt`, `docs/praktikum/modul-12.md`, `docs/praktikum/image/modul-12/ss-01-playwright-report.png`, `docs/praktikum/image/modul-12/ss-02-playwright-akses.png`, `AI_LOG.md`, `.agents/context/timeline.md`.
- **Korelasi Mata Kuliah:** PAW (`052355` — piramida uji Vitest 2-project, cakupan V8, mocking Server Action, E2E Playwright), Kriptografi (`052357` — cakupan uji Server Action rotasi/pencabutan kunci `Ed25519`), Keamanan Siber (`052353` — matriks RBAC `lib/auth/guards.ts`, *mutation testing* anti-IDOR & otorisasi, triase `npm audit` & Dependabot).
- **Verifikasi yang Dilakukan (Node `v24.24.0`):**
  - `npm run test:cakupan` → `15/15` file, `111/111` tes lulus (`Lines 75.42% >= 70%`, `Branches 62.46% >= 60%`).
  - Mutation Test 1 (`app/etalase-saya/actions.ts`) → `8 failed`, dipulihkan `git checkout --`.
  - Mutation Test 2 (`lib/dal/berkas.ts`) → `1 failed` (`[IDOR-NEG-01]`), dipulihkan `git checkout --`.
  - `npm run test:e2e -- --reporter=list,html` → `12/12` tes lulus (`16.3s`); `npx tsc --noEmit` & `npm run lint` diverifikasi bersih.


---

## Log Riwayat Penggunaan AI — Praktikum Modul 13 PAW (`M13-1`: Deployment, Healthcheck, Compose `migrate`, & CI)

- **Tanggal & Waktu:** 25 Desember 2026, 23:33 WIB
- **Alat / Model:** Antigravity IDE Agent (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Eksekusi Langkah M13-1 Praktikum Modul 13 PAW pada branch `praktikum/modul-13`: membuat endpoint `/api/health` (timeout 2,5s), menjadikan `output: "standalone"` kondisional, memperbaiki 1 error lint `CreateProjectForm.tsx`, menyiapkan `prisma.config.ts` untuk `DATABASE_URL_UNPOOLED`, menambahkan layanan `migrate` & rantai `depends_on` pada `compose.yaml` (`postgres:17-alpine`), serta membuat `.github/workflows/ci.yml`.
- **Bagian Kode / Berkas yang Terdampak:**
  - `app/api/health/route.ts` (Baru): Endpoint `GET /api/health` dengan `await connection()`, `SELECT 1` berbatas waktu 2,5 detik (`Promise.race` + `clearTimeout`), respons `200` (`ok`) / `503` (`gagal`), dan header `Cache-Control: no-store`.
  - `next.config.ts` & `Dockerfile`: `output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined` dan `BUILD_STANDALONE=1` di stage `builder`.
  - `components/features/client/CreateProjectForm.tsx`: Perbaikan `react-hooks/purity` dengan lazy state initializer pada `useState` untuk `deadlineDate`.
  - `prisma.config.ts` & `package.json`: Prioritas `DATABASE_URL_UNPOOLED ?? DIRECT_URL ?? env("DATABASE_URL")` dan penambahan skrip `typecheck` serta `build:vercel`.
  - `compose.yaml`: Penambahan `healthcheck` pada `db` (`postgres:17-alpine`) dan `app` (`/api/health`), layanan satu kali `migrate` (`backend` only), serta rantai `depends_on` (`db` healthy -> `migrate` completed -> `app` healthy -> `proxy`).
  - `.github/workflows/ci.yml` (Baru): Pipeline CI (`postgres:17`, Node 24, `lint`, `typecheck`, `prisma migrate deploy`, `test:run`, `build`, Playwright E2E, dan upload artefak laporan).
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Kesiapan deployment produksi (Vercel & Docker standalone), healthcheck dinamis, migrasi otomatis, dan pipeline CI/CD.
  - **Kriptografi (`052357`):** Menjaga variabel `STUDANCE_MASTER_KEY` tetap terisolasi di CI/Docker secrets tanpa hardcoded secrets.
  - **Keamanan Siber (`052353`):** Mempertahankan segmentasi jaringan `frontend`/`backend internal: true`, Caddy TLS, non-root `app`, `permissions: { contents: read }` pada CI, serta log error healthcheck tanpa kebocoran kredensial.
- **Verifikasi yang Dilakukan:**
  - `git ls-files | Select-String -Pattern '(^|/)\.env'` → hanya `.env.example` dan `.env.test.example`.
  - `npm run lint` → `0` error.
  - `npm run typecheck` → `0` error.
  - `npm run test:run` → `15/15` file (`111/111` tes) lulus.
  - `BUILD_STANDALONE=1 DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" npm run build` → lulus.

### M13-2: Uji Docker Build, Stack `compose.yaml`, & Endpoint `/api/health` di Ubuntu WSL

- **Tanggal & Waktu:** 25 Desember 2026, 23:53 WIB
- **Alat / Model:** Antigravity IDE Agent (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Eksekusi Langkah M13-2 Praktikum Modul 13 PAW pada branch `praktikum/modul-13`: menguji `docker build`, memeriksa ukuran image & `docker history`, menjalankan stack `compose.yaml` (`-p studance-m13`) di Ubuntu WSL, menguji respons `/api/health` (`200` saat DB hidup & `503` saat DB dihentikan), menyimpan bukti ke `docs/bukti/modul-13-docker.txt`, serta membersihkan stack uji.
- **Bagian Kode / Berkas yang Terdampak:**
  - `compose.yaml`: Memperbaiki escaping command layanan `migrate` (mengganti `tr -d '\r\n'` di dalam string YAML ganda yang terinterpretasi menjadi `'rn'` ke single-quoted `'export DATABASE_URL="$$(cat /run/secrets/database_url)" && npx prisma migrate deploy'`).
  - `docs/bukti/modul-13-docker.txt` (Baru): Bukti terminal asli pemeriksaan image, `docker history`, `id` non-root, `docker compose ps -a`, `logs migrate`, dan `curl` `/api/health` (`200` & `503`) tanpa nilai rahasia.
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Verifikasi build image standalone, migrasi otomatis sebelum aplikasi start, dan probe kesiapan `/api/health`.
  - **Kriptografi (`052357`):** Menjaga secret `studance_master_key` & `database_url` hanya terpasang saat runtime via `/run/secrets/*` dan nihil di layer image `runner`.
  - **Keamanan Siber (`052353`):** Verifikasi non-root container (`uid=1001(nextjs)`), terminasi TLS Caddy (`HTTP/2` + `HSTS`), serta isolasi jaringan `frontend`/`backend internal: true`.
- **Verifikasi yang Dilakukan:**
  - `docker image ls studance` → `studance:v0.3` (`364MB` disk usage, `95.6MB` content size).
  - `docker history --no-trunc studance:v0.3` → `CLEAN: tidak ada secret/password di layer image runner`.
  - `docker run --rm --entrypoint id studance:v0.3` → `uid=1001(nextjs)`.
  - `docker compose -p studance-m13 ps -a` → `db` `Up (healthy)`, `migrate` `Exited (0)`, `app` `Up (healthy)`, `proxy` `Up`.
  - `curl` HTTPS ke `/api/health` → `HTTP/2 200` (`no-store`, `{"status":"ok",...}`) saat DB hidup, dan `HTTP/2 503` (`no-store`, `{"status":"gagal","komponen":"database"}`) saat DB berhenti.

### M13-1b: Perbaikan CI (`npx prisma generate` sebelum `lint`/`typecheck`) & `build:vercel`

- **Tanggal & Waktu:** 26 Desember 2026, 00:16 WIB
- **Alat / Model:** Antigravity IDE Agent (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Memperbaiki kegagalan CI pada branch `praktikum/modul-13` dengan menjalankan `npx prisma generate` tepat setelah `npm ci` sebelum `npm run lint && npm run typecheck`, serta memperbarui skrip `build:vercel` di `package.json`.
- **Bagian Kode / Berkas yang Terdampak:**
  - `.github/workflows/ci.yml`: Menambahkan langkah `Generate Prisma Client` (`npx prisma generate`) setelah `npm ci` (memanfaatkan `DATABASE_URL` di `env:` tingkat job).
  - `package.json`: Memperbarui `"build:vercel"` menjadi `"prisma generate && prisma migrate deploy && next build"`.
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Menjamin artefak `@/generated/prisma/client` tersedia pada lingkungan CI bersih dan deployment Vercel sebelum kompilasi TypeScript/Next.js.
- **Verifikasi yang Dilakukan:**
  - `npx prisma generate` → sukses (`Generated Prisma Client (7.10.1)`).
  - `npm run lint` → `0` error.
  - `npm run typecheck` → `0` error.

### M13-3: Penyusunan Laporan Teknis `docs/praktikum/modul-13.md` & Verifikasi Kesiapan Merge PR #13

- **Tanggal & Waktu:** 26 Desember 2026, 01:28 WIB
- **Alat / Model:** Antigravity IDE Agent (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Menyusun laporan teknis penutup Praktikum Modul 13 PAW (`docs/praktikum/modul-13.md`) lengkap 7 bagian dengan data nyata dari `docs/bukti/modul-13-docker.txt`, GitHub Actions (run merah & run hijau), Vercel + Neon, serta uji asap HTTPS produksi, dan memperbarui `AI_LOG.md` serta `.agents/context/timeline.md`.
- **Bagian Kode / Berkas yang Terdampak:**
  - `docs/praktikum/modul-13.md` (Baru): Laporan teknis 7 bagian (Konfigurasi & Secrets, Container, Migrasi Basis Data, Continuous Integration, Deployment & Uji Asap, Kendala & Penyelesaian, Catatan Pemanfaatan AI) beserta tautan screenshot `ss-01-branch-protection.png` dan `s-02-cookie-secure.png`.
  - `AI_LOG.md` & `.agents/context/timeline.md`: Penambahan entri penutup M13-3.
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Dokumentasi lengkap arsitektur deployment produksi (Docker standalone + Vercel/Neon), migrasi deterministik, CI/CD, dan uji asap.
  - **Kriptografi (`052357`):** Verifikasi pemisahan secret lintas lingkungan (`LOCAL`/`CI`/`PROD`) dan atribut `Secure`/`HttpOnly` cookie sesi.
  - **Keamanan Siber (`052353`):** Dokumentasi Branch Protection `main`, layer image bersih non-root, header HSTS/CSP produksi, dan keterbatasan jujur filesystem ephemeral serverless.
- **Verifikasi yang Dilakukan:**
  - Pemeriksaan keberadaan berkas screenshot di `docs/praktikum/image/modul-13/` (`ss-01-branch-protection.png` dan `s-02-cookie-secure.png`).
  - Pemeriksaan `git status --short` dan `git ls-files` untuk memastikan tidak ada berkas rahasia yang ikut ter-track.


---

## Log Riwayat Penggunaan AI — Praktikum Modul 14 PAW (M14-1: Pengukuran Awal & Audit Baseline)

- **Tanggal & Waktu:** 26 Desember 2026, 02:30 WIB
- **Alat / Model:** Antigravity (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Menyiapkan branch `praktikum/modul-14`, membuat skrip median Lighthouse (`scripts/median-lh.mjs`), menambahkan toggle diagnosis lokal `PRISMA_LOG=query` pada `lib/db.ts` dan `.env.example`, memperkaya `prisma/seed.ts` dengan 30 layanan jasa sintetis idempoten (`perf-seed-01` s.d. `perf-seed-30`) tanpa menggeser data patokan tes, menjalankan 5 ulangan Lighthouse lokal (build produksi) & produksi Vercel, mengaudit INP/LCP (4× CPU) & JS transferred via Playwright CDP, menjalankan `npx next analyze --output`, menghitung baris `prisma:query`, serta mendokumentasikan `docs/praktikum/perf/kondisi-uji.md`.
- **Bagian Kode / Berkas yang Terdampak:**
  - `.gitignore` (menambahkan `docs/praktikum/perf/*.report.json`)
  - `scripts/median-lh.mjs` (baru; mendukung ekstraksi elemen LCP Lighthouse v13 `lcp-breakdown-insight` & fallback v12)
  - `lib/db.ts` & `.env.example` (toggle `PRISMA_LOG=query` untuk diagnosis lokal)
  - `prisma/seed.ts` (30 layanan sintetis `perf-seed-01`..`perf-seed-30` dengan timestamp historis Desember 2025 agar `seed-service-001` tetap di urutan teratas)
  - `docs/praktikum/perf/kondisi-uji.md` (baru)
  - `docs/praktikum/image/modul-14/ss-01-lh-sebelum.png` & `ss-02-perf-sebelum.png` (baru)
  - `.agents/context/timeline.md` (penambahan baris kronologis 39)
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Pengukuran performa Core Web Vitals (LCP, TBT, TTFB, CLS, INP), audit bundle klien (`next analyze`), dan audit efisiensi kueri ORM Prisma.
  - **Kriptografi (`052357`):** Menjaga data patokan kunci publik Ed25519 dan kredensial Argon2id di `prisma/seed.ts` tetap utuh dan idempoten.
  - **Keamanan Siber (`052353`):** Menjaga `PRISMA_LOG=` kosong secara default agar SQL tidak bocor ke log produksi serta menjaga `.gitignore` memblokir laporan mentah `.report.json`.
- **Verifikasi yang Dilakukan:**
  - `npx prisma migrate deploy` & `npx prisma db seed` dijalankan 2× berturut-turut: idempoten (`31` services, `3` users, `2` projects).
  - `npm run test:run`: `15/15` file, `111/111` tes lulus.
  - `npm run build` + `npm run start` + 5× Lighthouse lokal (`sebelum`: Skor `99`, LCP `913 ms`, TBT `92 ms`, TTFB `3 ms`, CLS `0.000`) & 5× Lighthouse Vercel (`prod-sebelum`: Skor `99`, LCP `2111 ms`, TBT `31 ms`, TTFB `19 ms`, CLS `0.000`).
  - Playwright CDP 4× CPU (`INP 24 ms`, JS transferred `158.91 KB`), `npx next analyze --output`, dan `PRISMA_LOG=query` (`4` baris query).


---

## Log Riwayat Penggunaan AI — Praktikum Modul 14 PAW (M14-2: Implementasi Optimasi Nyata, Indeks DB, Web Vitals & Pengukuran Ulang)

- **Tanggal & Waktu:** 26 Desember 2026, 02:47 WIB
- **Alat / Model:** Antigravity (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Menerapkan 4 optimasi nyata berdasarkan baseline M14-1 (proyeksi `select` minimal di `lib/dal/jasa.ts`, indeks komposit `[status, createdAt]` & `[serviceId, priceIdr]` di `prisma/schema.prisma` beserta bukti `EXPLAIN ANALYZE`, deduplikasi sesi `React.cache()` di `app/layout.tsx`, serta code splitting `next/dynamic` pada overlay Navbar di `components/layout/Navbar.tsx`), memasang pemantauan Web Vitals produksi (`components/layout/WebVitals.tsx` & `app/api/v1/vitals/route.ts`), lalu menjalankan pengukuran ulang lokal 5× Lighthouse (`sesudah`), audit CDP, `next analyze`, dan `PRISMA_LOG=query`.
- **Bagian Kode / Berkas yang Terdampak:**
  - `lib/dal/jasa.ts` (proyeksi `select` minimal + `packages: { select: { priceIdr: true }, take: 1 }`)
  - `prisma/schema.prisma` & `prisma/migrations/20261225194238_add_perf_indexes_service_catalog/migration.sql` (2 indeks komposit)
  - `docs/bukti/modul-14-explain.txt` (bukti `EXPLAIN ANALYZE` default & `enable_seqscan = off`)
  - `app/layout.tsx` (`React.cache()` pada `getInitialNavUser` & mount `<WebVitals />`)
  - `components/layout/Navbar.tsx` (`next/dynamic` dengan `ssr: false` untuk `NavbarProfileDropdown` & `NavbarTabletDrawer`)
  - `components/layout/WebVitals.tsx` & `app/api/v1/vitals/route.ts` (baru)
  - `docs/praktikum/image/modul-14/ss-03-lh-sesudah.png`, `docs/praktikum/perf/kondisi-uji.md`, `.agents/context/timeline.md`
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Optimasi kueri ORM, indeks basis data terverifikasi `EXPLAIN ANALYZE`, deduplikasi render server `React.cache()`, code splitting `next/dynamic`, dan telemetri RUM Web Vitals.
  - **Kriptografi (`052357`):** Menjaga seluruh modul kriptografi dan tes Ed25519/HKDF/AES-GCM tetap lulus 100% pasca-optimasi.
  - **Keamanan Siber (`052353`):** Validasi Zod `.strict()` + batas atas nilai pada `POST /api/v1/vitals`, sanitasi payload tanpa query string/PII, serta `PRISMA_LOG=` tetap kosong secara default.
- **Verifikasi yang Dilakukan:**
  - `npx prisma migrate dev --name add_perf_indexes_service_catalog`, `npx prisma generate`, `npm run db:test`: sukses.
  - `npm run lint` (`0` error), `npm run typecheck` (`0` error), `npm run test:run` (`15/15` file, `111/111` tes lulus), `npm run build` (sukses).
  - 5× Lighthouse lokal (`sesudah`: Skor `97`, LCP `915 ms`, TBT `104 ms`, TTFB `4 ms`, CLS `0.000`), CDP INP 4× CPU (`24 ms`), JS transferred (`162.81 KB`), `PRISMA_LOG=query` (`4` baris dengan proyeksi kolom ramping), dan uji `POST /api/v1/vitals` (`204` valid / `400` invalid + log JSON terverifikasi).


---

## Log Riwayat Penggunaan AI — Praktikum Modul 14 PAW (M14-3: Pengukuran Produksi Ulang & Laporan Akhir `modul-14.md`)

- **Tanggal & Waktu:** 26 Desember 2026, 03:03 WIB
- **Alat / Model:** Antigravity (Gemini)
- **Tujuan & Ringkasan Prompt:**
  Menjalankan pengukuran ulang 5 ulangan Lighthouse CLI pada URL produksi Vercel (`prod-sesudah` @ commit `5264714` / `11b3865`), memperbarui `docs/praktikum/perf/kondisi-uji.md`, menyusun laporan teknis lengkap 7 bagian `docs/praktikum/modul-14.md` sesuai Rubrik Tabel 5 Modul 14 menggunakan bukti nyata (Lighthouse median, Playwright CDP, `EXPLAIN ANALYZE`, dan log `web-vital` Vercel Runtime Logs), serta menyinkronkan `AI_LOG.md` dan `.agents/context/timeline.md` tanpa mengubah kode aplikasi.
- **Bagian Kode / Berkas yang Terdampak:**
  - `docs/praktikum/perf/kondisi-uji.md` (menambahkan hasil `prod-sesudah` & commit produksi `5264714`)
  - `docs/praktikum/modul-14.md` (baru — laporan teknis lengkap 7 bagian)
  - `AI_LOG.md` & `.agents/context/timeline.md` (penambahan baris kronologis 41)
- **Korelasi Mata Kuliah:**
  - **PAW (`052355`):** Dokumentasi metodologi pengukuran performa web, analisis sebelum–sesudah lab vs produksi, pemantauan Web Vitals produksi, dan prosedur rollback.
  - **Kriptografi (`052357`):** Menjaga integritas artefak tanpa mengubah modul kriptografi eksisting.
  - **Keamanan Siber (`052353`):** Memastikan tidak ada `.report.json` atau secrets yang ter-commit serta payload log `web-vital` bersih dari PII.
- **Verifikasi yang Dilakukan:**
  - 5× Lighthouse CLI produksi (`https://studance-bice.vercel.app/cari-jasa` → `prod-sesudah`: Skor `99`, LCP `2.136 ms`, TBT `27 ms`, TTFB `20 ms`, CLS `0.000`, elemen LCP `<h1>Cari Jasa Terverifikasi</h1>`).
  - `git status --untracked-files=all --short` memastikan hanya file dokumentasi yang berubah dan tidak ada `.report.json` maupun perubahan pada `app/`, `components/`, `lib/`, `prisma/`.
