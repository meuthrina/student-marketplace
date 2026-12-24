# Konteks Bisnis — Studance (Single Source of Truth)

Dokumen ini adalah acuan utama bisnis **Studance** hasil finalisasi riset dan perancangan produk. Seluruh fitur, model data Prisma, endpoint API, teks antarmuka, dan lainya wajib mengacu ke sini.

---

## 1. Visi Utama & Urgensi Masalah

**Visi:** Menciptakan ekosistem _two-sided marketplace_ jasa digital, kreatif, akademis, dan operasional harian yang **eksklusif bagi mahasiswa aktif terverifikasi (`.ac.id` / KTM)** lintas seluruh program studi di Indonesia, agar mahasiswa dapat memonetisasi keterampilan kuliah, meraih proyek berbayar pertama, dan membangun portofolio nyata sebelum lulus. Di sisi lain, masyarakat umum, pelaku UMKM, organisasi, dan sivitas akademika memperoleh akses jasa mahasiswa yang terstandar, transparan, dan aman.

**Fakta & Urgensi Masalah:**

- Pengangguran terbuka lulusan perguruan tinggi (D4–S3) mencapai **1.010.652 orang** (TPT 5,39% > nasional 4,76%, BPS Feb 2025) dan naik menjadi **1.033.737 orang** (14,27% dari total pengangguran nasional, BPS Feb 2026).
- **33,50%** lulusan pendidikan tinggi mengalami ketidaksesuaian bidang kerja (_mismatch_, Kemnaker), dan **63%** pencari kerja terhambat tuntutan pengalaman kerja (Populix, 2026) di era rekrutmen berbasis pembuktian keterampilan (_skill-based_).
- Potensi **>23 juta pelajar/mahasiswa aktif** (PDDikti, 2025) belum terhubung dengan kebutuhan digitalisasi **64 juta UMKM** (baru ~40% terintegrasi digital penuh, Komdigi 2026).
- **Paradoks Pengalaman:** Mahasiswa kalah bersaing dengan _freelancer_ senior/agensi di platform umum (Fiverr/Upwork), sementara transaksi informal lewat chat pribadi tidak terstandar, rawan sengketa, dan tidak menghasilkan rekam jejak digital terverifikasi.

---

## 2. Solusi Utama: Dual-Mechanism Marketplace

Studance beroperasi melalui **dua mekanisme transaksi yang terpisah secara jelas** di antarmuka dan alur kerja:

### Mekanisme 1 — Katalog Jasa (`/cari-jasa` | _Service Catalog_)

- Mahasiswa aktif terverifikasi memajang paket keahlian lintas prodi di etalase profilnya (desain grafis, pemrograman, olah data, penulisan, transkrip wawancara, fotografi, desain slide, jasa isi kuesioner, hingga bantuan teknis/operasional harian).
- Setiap _listing_ memuat kategori, deskripsi layanan, rincian paket, harga Rupiah (IDR), estimasi durasi, batasan revisi, dan sampel karya.
- Klien mencari (mendukung _guest browsing_ dengan filter harga, rating, kategori, durasi, asal kampus), mengirim **Request Scope** & berdiskusi pra-checkout, lalu memesan.

### Mekanisme 2 — Papan Proyek (`/cari-proyek` | Project Board\)

- Solusi saat klien tidak menemukan jasa spesifik di katalog, sekaligus pintu masuk bagi mahasiswa baru yang belum memiliki etalase/portofolio.
- Klien memposting kebutuhan proyek, anggaran (IDR), tenggat waktu, serta memilih visibilitas:
  1. **Terbuka Umum:** Dapat dilamar oleh seluruh mahasiswa terverifikasi nasional.
  2. **Khusus Internal Kampus Tertentu:** Hanya dapat dilamar oleh mahasiswa terverifikasi dari perguruan tinggi tertentu.
- Mahasiswa terverifikasi mengajukan proposal singkat & sampel kemampuan; klien menyeleksi dan mengonfirmasi satu kandidat.

**Pelindung Transaksi Bersama (Kedua Mekanisme):**

- **Escrow (Penahanan Dana Sementara):** Dana ditahan sistem sejak transaksi/proyek aktif, dicairkan (_withdraw_) ke mahasiswa hanya setelah klien klik **ACC/Approve**, atau di-_refund_ penuh ke klien jika proyek dibatalkan/kedaluwarsa tanpa pelamar terpilih.
- **Order & Progress Workspace:** Ruang pemantauan bersama berisi hitung mundur tenggat, riwayat draf/revisi, unggah _deliverables_ resmi, tombol ACC/Approve, tombol komplain, dan rating ulasan.

---

## 3. Arsitektur Peran Terpadu (Unified Account — 3 Core Roles)

**Aturan Desain:** TIDAK ADA tombol toggle pindah peran Buyer/Seller. Semua akun terdaftar adalah akun terpadu dengan 3 tingkat hak akses:

1. **Klien / User Umum (Peran Dasar Otomatis pasca-daftar):**
   - _Guest browsing_ di halaman publik; login wajib saat _Request Scope_, diskusi, atau _posting_ proyek.
   - Mencari & memesan jasa, berdiskusi, _checkout_, memantau progres & revisi, klik _ACC/Approve_, mengajukan komplain mediasi, memberi rating/ulasan, serta memposting & menyeleksi pelamar proyek.
2. **Penyedia Jasa — Mahasiswa Aktif Terverifikasi (Terbuka setelah lolos verifikasi `.ac.id` / KTM):**
   - Tetap dapat bertindak sebagai Klien bila memesan jasa mahasiswa lain atau memposting proyek internal kampus.
   - Akses **Etalase Jasa (`/etalase-saya`)**, **Sakelar Status Akademik (`Aktif` / `Sibuk`)** untuk mencegah bentrok jadwal kuliah/ujian, manajemen pesanan masuk (_Accept/Reject_), pelamaran proyek, unggah _deliverables_, dan **Withdraw** saldo.
   - Riwayat pesanan selesai & ulasan klien otomatis menjadi **portofolio digital terverifikasi** di profil mahasiswa.
3. **Administrator / Admin Platform (`/admin`):**
   - **Validator:** Memeriksa dan menyetujui/menolak verifikasi status mahasiswa aktif (email kampus `.ac.id` / foto KTM).
   - **Mediator:** Menangani tiket komplain/sengketa (_dispute_) dengan meninjau kesepakatan _scope_, riwayat diskusi, dan _deliverables_ untuk memutuskan pencairan ke mahasiswa atau _refund_ ke klien.
   - **Moderator:** Mengelola kategori layanan dan menindak _listing_ jasa/proyek yang melanggar hukum atau **etika akademik (anti-perjokian tugas kuliah, ujian, atau skripsi ilegal)**.

---

## 4. 6 Modul Fungsional MVP & 3 Alur End-to-End

### 6 Modul Fungsional

1. **Autentikasi, Profil & Verifikasi Kampus** (termasuk pengenal asal perguruan tinggi untuk filter internal kampus & status `Aktif/Sibuk`).
2. **Katalog Jasa & Pencarian Multi-Filter** (kata kunci, rentang harga IDR, rating, kategori lintas prodi, durasi, asal kampus).
3. **Papan Proyek Terbuka & Internal** (form proyek, visibilitas Umum vs Internal Kampus, deposit _Escrow_, seleksi proposal masuk).
4. **Komunikasi & Negosiasi Pra-Checkout** (_Request Scope_ + ruang diskusi terstruktur persisten dengan lampiran dokumen referensi — tanpa WebSocket _real-time_).
5. **Escrow & Dompet Saldo** (simulasi QRIS/VA _Mock Escrow_, pencairan ke saldo _withdraw_, dan mekanisme _refund_).
6. **Ruang Kerja Pesanan (_Order & Progress Workspace_)** (tenggat, draf/revisi, unggah _deliverables_, tombol _ACC/Approve_, komplain, rating/ulasan).

### 3 Alur Transaksi Utama

- **Alur 1 — Cari & Pesan Jasa (Klien):** Cari & Filter → Detail Jasa → Login & Kirim _Request Scope_ → Diskusi → Checkout → _Maintain_ & Revisi → _Client ACC_ → Rating & Portofolio Otomatis.
- **Alur 2 — Buka & Kelola Jasa (Mahasiswa):** Daftar & Profil → Verifikasi `.ac.id`/KTM → Buat Listing di `/etalase-saya` → Respons _Request Scope_ → Konfirmasi Pesanan (_Accept_) → Kirim _Deliverables_ → _Client ACC_ → _Withdraw_.
- **Alur 3 — Posting Proyek (Klien):** Daftar → Buat Listing Proyek (Umum / Internal Kampus) → Deposit _Escrow_ → _Published_ → Seleksi Proposal & Konfirmasi Mahasiswa → _Progress & Maintain_ → _Approve_ Hasil → _Payout_ ke Mahasiswa & Rating 2 Arah.

---

## 5. Batasan Ruang Lingkup (Scope & Non-Goals)

- **Wajib:** Mata uang UI bisnis penuh **Rupiah (IDR)**; penyedia jasa eksklusif mahasiswa aktif terverifikasi lintas jurusan; portofolio otomatis berbasis riwayat transaksi selesai.
- **Dilarang (Non-Goals):**
  1. Portal lowongan kerja penuh waktu (_full-time job board_) atau magang kurikuler.
  2. Modul sertifikasi/verifikasi CV eksternal yang rumit.
  3. _Payment gateway_ uang riil produksi (gunakan simulasi status _Mock Escrow_).
  4. Chat WebSocket _real-time_ atau _video call_ (gunakan diskusi terstruktur berbasis database).
  5. Layanan perjokian akademik ilegal.

---

## 6. Kerangka Pembangunan & KPI Dampak

**4 Kerangka Strategis:**

- **SDGs:** Tujuan 4 (Target 4.4 — keterampilan teknis & kewirausahaan pemuda) dan Tujuan 8 (Target 8.3 — pekerjaan layak & pemberdayaan ekonomi kreatif/UMKM).
- **Revolusi Industri 4.0:** _Making Indonesia 4.0_ (pilar SDM & digitalisasi UMKM lokal melalui _gig economy_ kampus).
- **Kampus Berdampak:** _Diktisaintek Berdampak_ (hilirisasi keilmuan ruang kelas menjadi solusi berdampak ekonomi nyata).
- **Asta Cita:** Asta Cita ke-3 (lapangan kerja berkualitas, kewirausahaan, industri kreatif) dan ke-4 (penguatan SDM, sains, teknologi, peran pemuda).
