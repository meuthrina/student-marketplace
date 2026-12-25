# Dokumen Keputusan Arsitektur Kriptografi

**Mata Kuliah:** Kriptografi (`052357`) | Terintegrasi dengan PAW (`052355`) & KKS (`052353`)  
**Program Studi:** Ilmu Komputer, Universitas Pertamina  
**Penyusun:** Iman Dwi Satrio (NIM: 105224029)  
**Acuan:** `docs/kebutuhan.md` (`K-01`–`K-12`), `security/asset-inventory.md` (`A-01`–`A-14`), `security/dfd.md`, `security/threat-model.md` (`T-01`–`T-14`), dan `security/risk-register.md` (`R-01`–`R-14`)

---

## 1. Peta Keputusan Kriptografi Studance (Ringkasan Eksekutif)

Seluruh keputusan kriptografi diturunkan langsung dari kebutuhan produk dan ancaman STRIDE dengan alur **Kebutuhan → Alternatif → Mekanisme Terpilih → Alasan & Keterbatasan**.

|   ID ADR   | Flow / Fitur Produk                                                       |               Kebutuhan & Ancaman               | Mekanisme Terpilih                                                                                                                | Tujuan Keamanan Utama                                                    |
| :--------: | :------------------------------------------------------------------------ | :---------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **ADR-01** | Autentikasi & Kata Sandi Akun Terpadu                                     |             `K-07` · `T-01`, `R-06`             | **Argon2id** (kustom di Better Auth) + **CSPRNG** sesi                                                                            | Kerahasiaan _at-rest_ & tahan _GPU/ASIC brute-force_                     |
| **ADR-02** | Verifikasi Mahasiswa `.ac.id` (OTP)                                       |             `K-08` · `T-11`, `R-12`             | **CSPRNG** (6 digit) + **HMAC-SHA256** (HKDF `otp-verification`) + TTL 15 menit                                                   | Autentisitas & tahan _offline brute-force_ bila DB bocor                 |
| **ADR-03** | Proposal Proyek (_Sealed Proposal Vault_) & Foto KTM (UU PDP)             | `K-05`, `K-08` · `T-02`, `T-06`, `R-02`, `R-07` | **HKDF-SHA256** + **AES-256-GCM** (Nonce 96-bit unik + AAD kontekstual)                                                           | Kerahasiaan, integritas AEAD & anti _context-swapping_                   |
| **ADR-04** | Bukti Penyelesaian Pesanan & Portofolio Terverifikasi                     |     `K-11` · `T-13`, `T-14`, `R-04`, `R-14`     | **SHA-256** (_deliverables_) + **Ed25519** (_Platform-Signed Attestation_) + Kunci Aktif Tunggal & Daftar Cabut (`revokedKeyIds`) | Integritas, autentisitas & nirsangkal (_non-repudiation_)                |
| **ADR-05** | Integritas Audit Log Keamanan (`DS2`)                                     |         `K-07`, `K-12` · `T-04`, `R-08`         | **Tamper-Evident Hash Chain** (**HMAC-SHA256** berantai, subkunci `audit-log`)                                                    | Deteksi penghapusan/modifikasi baris log (_anti-tampering_)              |
| **ADR-06** | Ruang Diskusi `/chat` & _Request Scope_ (Keputusan Non-Enkripsi Aplikasi) |         `K-02`, `K-06` · `T-05`, `R-09`         | **TLS 1.3** (_in-transit_) + **RBAC Keanggotaan Utas** (tanpa enkripsi aplikasi _at-rest_)                                        | Menjaga kemudahan audit sengketa Admin Mediator tanpa _over-engineering_ |

---

## 2. Fondasi Manajemen Kunci & Penurunan Subkunci (`DS4`)

Mengacu pada **NIST SP 800-57 Part 1 §5.2 (_Key Usage_)**, satu kunci kriptografi tidak boleh dipakai untuk dua tujuan berbeda. Studance menerapkan prinsip **Satu Kunci Master → Banyak Subkunci Terisolasi** menggunakan **HKDF-SHA256 (RFC 5869)**:

$$K_{\text{sub}} = \text{HKDF-Expand}\Big(\text{HKDF-Extract}(\text{salt}=\emptyset,\ \text{IKM}=\text{MasterKey}),\ \text{info}=\text{"studance:v1:"} \parallel \text{purpose},\ L=32\Big)$$

| Label `purpose` (HKDF) | Mekanisme Pengguna       | Ruang Lingkup Data                                   |
| :--------------------- | :----------------------- | :--------------------------------------------------- |
| `proposal-encryption`  | `AES-256-GCM` (`ADR-03`) | Payload proposal proyek mahasiswa (`A-04`)           |
| `ktm-encryption`       | `AES-256-GCM` (`ADR-03`) | Berkas foto KTM mahasiswa di `DS3` (`A-02`)          |
| `otp-verification`     | `HMAC-SHA256` (`ADR-02`) | Digest kode OTP 6-digit verifikasi `.ac.id` (`A-02`) |
| `audit-log-chain`      | `HMAC-SHA256` (`ADR-05`) | Rantai integritas entri log keamanan `DS2` (`A-13`)  |

**Aturan Penyimpanan Kunci (`DS4`):**

- Seluruh kunci (`MasterKey` 256-bit dan kunci privat `Ed25519`) dibangkitkan via CSPRNG sistem operasi dan disimpan **di luar repositori Git** (`environment variable` atau berkas terproteksi di luar direktori proyek, diblokir `.gitignore`).
- Pada sistem POSIX/Linux, berkas kunci wajib memiliki izin ketat **`0o600`**; pemuatan kunci gagal tertutup (_fail-closed_) bila izin terlalu terbuka atau panjang kunci tidak valid.
- Penulisan berkas kunci baru menggunakan flag eksklusif (`O_CREAT | O_EXCL` / `wx`) agar kunci aktif tidak tertimpa tidak sengaja.

---

## 3. Rincian Keputusan per Pilar (ADR-01 s.d. ADR-06)

### ADR-01: Hashing Kata Sandi dengan Argon2id (`K-07`)

- **Kebutuhan:** Melindungi kata sandi akun terpadu di `DS1` (`A-01`) dari serangan _offline cracking_ berbasis GPU/ASIC jika terjadi kebocoran basis data (`T-01`).
- **Perbandingan Alternatif:**
  | Parameter | `scrypt` (Bawaan Better Auth) | **`Argon2id` (Pilihan)** | `bcrypt` |
  | :--- | :--- | :--- | :--- |
  | Ketahanan GPU/ASIC | Tinggi (_memory-hard_) | **Tertinggi (pemenang PHC & rekomendasi utama OWASP)** | Sedang (batas memori kecil) |
  | Ketahanan _Side-Channel_ | Baik | **Hibrida (tahan _side-channel_ + _GPU cracking_)** | Baik |
  | Batas Panjang Masukan | Tidak terbatas | **Tidak terbatas (sesuai NIST 800-63B-4 s.d. 64+ karakter)** | Terpotong di 72 byte |
- **Keputusan & Alasan:** Memilih **Argon2id** melalui konfigurasi _custom password hasher_ pada Better Auth karena merupakan standar rekomendasi utama OWASP dan mendukung kata sandi panjang (NIST SP 800-63B-4) tanpa pemotongan 72 byte.
- **Parameter Target:** Garam (_salt_) acak 16 byte per pengguna (CSPRNG), memori minimal `19 MiB`–`64 MiB`, iterasi `>= 2`, paralelisme `1`, keluaran hash 32 byte.

---

### ADR-02: OTP Verifikasi `.ac.id` dengan CSPRNG + HMAC-SHA256 (`K-08`)

- **Kebutuhan:** Memastikan hanya pemilik email `.ac.id` sah yang mendapat status Mahasiswa Terverifikasi (`T-11`). Karena ruang kunci OTP 6-digit hanya $10^6$ kemungkinan, hash biasa tanpa kunci rahasia sangat mudah di-_brute-force_ jika tabel DB bocor.
- **Perbandingan Alternatif:**
  - `SHA-256 + Salt Acak`: Sederhana, tetapi tetap dapat dihitung ulang (_offline brute-force_) dalam hitungan detik bila penyerang memperoleh salinan `DS1`.
  - **`CSPRNG + HMAC-SHA256` (Pilihan):** Mengikat digest OTP ke subkunci rahasia server (`otp-verification` dari HKDF) dan konteks (`userId|email|expiresAt`), sehingga salinan DB saja tidak cukup untuk menebak OTP.
- **Parameter & Kontrol:** 6 digit dibangkitkan via CSPRNG (_rejection sampling_ agar bebas bias modulo), masa berlaku **15 menit** (TTL), perbandingan digest konstan waktu (`timingSafeEqual`), satu kali pakai (_single-use_), dan batas percobaan verifikasi.

---

### ADR-03: Enkripsi Terautentikasi AES-256-GCM untuk Proposal Proyek & Foto KTM (`K-05`, `K-08`)

- **Kebutuhan:**
  1. **Proposal Proyek (`A-04`, `T-02`):** Nominal penawaran dan strategi teknis mahasiswa wajib rahasia (_anti-underbidding_), terjaga integritasnya, dan terkunci pada konteks proyek dan pelamarnya (_anti context-swapping_).
  2. **Foto KTM (`A-02`, `T-06`):** Data pribadi sensitif di bawah UU PDP yang disimpan di `DS3`; bila direktori berkas bocor, berkas tidak boleh langsung terbaca.
- **Perbandingan Alternatif Mode Enkripsi:**
  | Parameter | `AES-CBC + HMAC` | `ChaCha20-Poly1305` | **`AES-256-GCM` (Pilihan)** |
  | :--- | :--- | :--- | :--- |
  | Standar | NIST SP 800-38A + RFC 2104 | RFC 8439 | **NIST SP 800-38D (AEAD baku)** |
  | Risiko Implementasi | Tinggi (butuh 2 kunci, rentan _padding oracle_ & salah urut MAC) | Rendah (AEAD) | **Rendah (AEAD tunggal, tanpa padding)** |
  | Dukungan AAD | Harus dirangkai manual di HMAC | Ya | **Ya (native GHASH)** |
  | Akselerasi Perangkat Keras | Parsial | Berbasis CPU software | **Native AES-NI pada server modern** |
- **Keputusan & Parameter Teknis:**
  - Algoritma: **`AES-256-GCM`** (kunci 32 byte dari HKDF, _nonce_ 12 byte / 96-bit unik via CSPRNG per enkripsi, _auth tag_ 16 byte / 128-bit).
  - **Aturan Kritis Nonce:** Nonce pantang digunakan ulang pada kunci yang sama.
  - **Pengikatan Konteks (AAD):**
    - Proposal Proyek: `proposal|proyek:${projectId}|student:${studentId}` (subkunci `proposal-encryption`).
    - Foto KTM: `ktm|user:${userId}|req:${verificationId}` (subkunci `ktm-encryption`).
  - **Validasi Batas Masukan (_Fail-Closed_):** Seluruh masukan dinormalisasi Unicode NFC, dicek tipe ketat (tolak `NaN`, `Infinity`, angka negatif, properti asing), dan langsung melempar galat bila tag verifikasi gagal tanpa mengekspos _plaintext_.

---

### ADR-04: Tanda Tangan Digital Ed25519 & Siklus Hidup Kunci untuk Bukti Portofolio (`K-11`)

- **Kebutuhan:** Ketika klien klik **ACC/Approve** pada pesanan jasa maupun proyek, platform menerbitkan bukti penyelesaian yang terikat ke ringkasan transaksi dan berkas _deliverables_ (`A-07`, `T-13`). Enkripsi simetris tidak menyediakan nirsangkal (_non-repudiation_) karena kunci sama-sama bisa memodifikasi dan memverifikasi; dibutuhkan kriptografi kunci publik.
- **Model Kepemilikan Kunci:** **_Platform-Signed Attestation_**. Server Studance menandatangani ringkasan transaksi menggunakan kunci privat platform (`DS4`), lalu memublikasikan kunci publik agar keaslian portofolio mahasiswa dapat diverifikasi secara independen tanpa membebani pengguna mengelola kunci privat sendiri.
- **Perbandingan Alternatif Algoritma Kunci Publik:**
  | Parameter | `RSA-PSS 3072-bit` | `ECDSA P-256 (ES256)` | **`Ed25519` (Pilihan)** |
  | :--- | :--- | :--- | :--- |
  | Ukuran Kunci Publik / Tanda Tangan | ~384 B / 384 B (besar) | 64 B / 64 B | **32 B / 64 B (sangat ringkas)** |
  | Risiko _Nonce Reuse_ | Tidak ada | **Fatal (1 kali nonce sama membocorkan kunci privat)** | **Kebal (tanda tangan deterministik RFC 8032)** |
  | Performa Penandatanganan | Lambat | Cepat | **Sangat cepat & tahan _side-channel_** |
  | Dukungan `node:crypto` | Native | Native | **Native (tanpa dependensi eksternal)** |
- **Payload Kanonis yang Ditandatangani:**
  Serialisasi JSON kanonis (urutan kunci deterministik, normalisasi NFC) berisi:
  `{ version, keyId, orderId, orderType, clientId, providerId, amountIdr, approvedAt, deliverableSha256 }`
- **Manajemen Siklus Hidup Kunci (Kunci Aktif Tunggal + Daftar Cabut Sederhana):**
  - _Pembangkitan:_ Pasangan kunci `Ed25519` dibangkitkan via CSPRNG dengan pengenal unik `keyId` (format misalnya `studance-ed25519-YYYYMM`).
  - _Penyimpanan:_ Kunci privat hanya di `DS4` (di luar repo, izin `0o600`); kunci publik disimpan sebagai metadata verifikasi yang dapat diakses publik.
  - _Pencabutan (`revokedKeyIds`):_ Sistem menyimpan daftar `revokedKeyIds` untuk kunci yang dikompromi/dicabut. Setiap proses verifikasi wajib memeriksa daftar ini terlebih dahulu; jika `keyId` termasuk dalam `revokedKeyIds`, verifikasi **gagal tertutup (_fail-closed_)** meskipun secara matematis tanda tangannya cocok.
  - _Rotasi & Pemusnahan:_ Saat kunci baru diterbitkan, kunci privat lama dihapus aman dari lingkungan _signing_ aktif dan `keyId` baru mulai digunakan untuk transaksi berikutnya.

---

### ADR-05: _Tamper-Evident Hash Chain_ pada Audit Log Keamanan (`DS2`, `T-04`)

- **Kebutuhan:** Mencegah penghapusan atau pengubahan diam-diam pada catatan kejadian keamanan (login gagal, validasi KTM, putusan sengketa Admin, mutasi Proteksi Dana) di `DS2` (`A-13`).
- **Perbandingan Alternatif:**
  - _Log JSON Append-Only Biasa:_ Mudah diterapkan, tetapi perubahan 1 baris oleh pihak yang mendapat akses berkas tidak terdeteksi secara kriptografis.
  - **_Tamper-Evident Hash Chain_ dengan `HMAC-SHA256` (Pilihan):** Setiap entri log $E_i$ memuat `prevHash` (digest entri $E_{i-1}$, dengan `GENESIS` untuk entri pertama) dan `entryMac = HMAC-SHA256(K_audit, prevHash || canonical(E_i))`.
- **Alasan:** Ringan (tidak memerlukan blockchain/konsensus), memanfaatkan subkunci HKDF `audit-log-chain`, dan menyediakan fungsi verifikasi rantai otomatis yang langsung menunjuk indeks baris log apabila ada 1 entri yang dihapus, disisipkan, atau diubah.

---

### ADR-06: Keputusan Non-Enkripsi Aplikasi untuk `/chat` & _Request Scope_ (`K-02`, `K-06`)

- **Kebutuhan:** Melindungi kerahasiaan percakapan pra-checkout (`A-05`, `T-05`) sekaligus menjaga kemampuan Admin Mediator meninjau riwayat diskusi secara cepat saat terjadi komplain/sengketa (`K-12`).
- **Keputusan & Alasan:** Tidak menerapkan enkripsi aplikasi _at-rest_ pada teks pesan `/chat`. Perlindungan ditegakkan melalui **TLS 1.3** (_in-transit_) dan **RBAC keanggotaan utas** di sisi server (`P1`/`P2`). Keputusan ini mencegah _over-engineering_ dan mempertahankan kemampuan pencarian/audit mediasi yang efisien.

---

## 4. Rencana Skenario Pengujian Kriptografi (Positif & Negatif)

Seluruh modul kriptografi wajib diuji secara otomatis dengan prinsip **_fail-closed_** sebelum rilis `v0.3`/`v1.0`:

1. **Uji `Argon2id` (`ADR-01`):** Kata sandi benar lolos; kata sandi salah dan hash rusak ditolak; dua kata sandi identik menghasilkan hash berbeda (garam unik).
2. **Uji OTP `HMAC-SHA256` (`ADR-02`):** OTP benar dalam 15 menit lolos; OTP salah, OTP kedaluwarsa (`>15 menit`), OTP dipakai ulang, dan OTP dengan konteks `userId`/email berbeda ditolak.
3. **Uji `AES-256-GCM` & HKDF (`ADR-03`):**
   - _Round-trip_ Proposal & Foto KTM berhasil dengan nonce berbeda tiap enkripsi; subkunci `proposal-encryption` $\neq$ `ktm-encryption` $\neq$ `otp-verification`.
   - _Uji Negatif:_ _Bit-flip_ 1 bit pada _ciphertext_, _auth tag_ diubah, kunci salah, dan _context-swapping_ (AAD `projectId`/`userId` berbeda) seluruhnya ditolak dengan galat autentikasi.
   - _Uji Batas Masukan & Kunci:_ Normalisasi NFC vs NFD konsisten; masukan cacat (`NaN`, negatif, properti asing) ditolak; berkas kunci dengan izin terbuka (`0o644`) atau panjang salah ditolak; flag `O_EXCL` menolak penimpaan kunci.
4. **Uji `Ed25519` & Siklus Kunci (`ADR-04`):**
   - Bukti penyelesaian yang ditandatangani lolos verifikasi dengan kunci publik sesuai `keyId`.
   - _Uji Negatif:_ Perubahan 1 karakter pada ringkasan transaksi atau 1 byte pada berkas _deliverables_ (hash SHA-256 berubah) ditolak; tanda tangan dengan kunci publik salah ditolak; bukti dari `keyId` yang masuk `revokedKeyIds` ditolak secara _fail-closed_.
5. **Uji _Hash Chain_ Log (`ADR-05`):** Rantai log utuh lolos verifikasi; pengubahan 1 karakter pesan log atau penghapusan 1 baris di tengah rantai langsung terdeteksi oleh verifier.

---

## 5. Keterbatasan & _Trade-Off_ yang Diakui

1. **Trade-Off Manajemen Kunci Tunggal (`ADR-04`):** Karena menggunakan model kunci aktif tunggal + `revokedKeyIds` (bukan registri multi-status `ACTIVE/VERIFY_ONLY/REVOKED`), saat dilakukan rotasi kunci rutin (tanpa kebocoran), sistem tetap harus mempertahankan pemetaan `keyId -> publicKey` untuk kunci lama atau menandatangani ulang bukti lama agar portofolio historis tetap dapat diverifikasi. Daftar `revokedKeyIds` khusus digunakan untuk membatalkan kunci yang dikompromi.
2. **Kepercayaan pada Platform (_Platform-Signed Attestation_):** Tanda tangan `Ed25519` membuktikan bahwa _platform Studance_ mengesahkan penyelesaian transaksi pada waktu tersebut, bukan tanda tangan kunci privat individual milik klien/mahasiswa. Bila kunci privat server bocor sebelum dicabut, penyerang dapat memalsukan bukti baru hingga kunci dimasukkan ke `revokedKeyIds`.
3. **Keterbatasan Enkripsi _At-Rest_ Foto KTM & Proposal:** Selama proses dekripsi berlangsung di memori server (`TB2`), kompromi penuh terhadap _runtime_ kontainer tetap berisiko mengekspos data aktif di RAM; karena itu kriptografi ini wajib berjalan berdampingan dengan pengerasan kontainer _non-root_ dan kontrol RBAC (`R-05`).
4. **Data `/chat` Tanpa Enkripsi Aplikasi (`ADR-06`):** Jika terjadi kompromi penuh pada basis data `DS1`, teks pesan `/chat` dapat terbaca oleh penyerang. Risiko ini dimitigasi oleh isolasi jaringan internal database (`R-01`) dan proteksi akses server.

---

## 6. Keputusan Desain Tugas 3 Bagian B — ADR-07: Manajemen Siklus Hidup Kunci Ed25519 & Transparansi Kunci Publik Portofolio

### 1. Pertanyaan

Bagaimana platform Studance dapat merotasi kunci penandatanganan `Ed25519` secara rutin dan menangani insiden kebocoran kunci darurat tanpa merusak validitas bukti portofolio historis milik mahasiswa, sekaligus memudahkan perekrut memverifikasi keaslian kunci publik platform?

### 2. Konteks

Pada Studance v2 (`crypto-v0.3`), setiap pesanan yang disetujui klien (**ACC/Approve**) menghasilkan `CompletionProof` bertanda tangan `Ed25519` (*Platform-Signed Attestation*). Peran terkait mencakup **Perekrut/Klien** (verifikator publik melalui `PortfolioVerifyModal` dan `GET /api/v1/portofolio/keys`), **Mahasiswa Terverifikasi** (pemilik portofolio jangka panjang), serta **Admin Studance** (operator rotasi dan pencabutan kunci melalui `/admin`). Batasan MVP melarang ketergantungan pada CA berbayar atau HSM eksternal.

### 3. Kriteria (Berbobot)

1. **Integritas Audit Portofolio Lama (`30%`):** Bukti yang terbit sah sebelum rotasi rutin atau sebelum insiden kebocoran tidak boleh otomatis menjadi tidak sah.
2. **Respons Kebocoran Kunci (`25%`):** Admin harus mampu mencabut kunci secepat mungkin dengan batas waktu dugaan kompromi (`revokedSince`) berbasis jam server (*fail-closed*).
3. **Kemudahan Verifikasi Pihak Ketiga (`20%`):** Perekrut dapat memeriksa status kunci dan sidik jari SHA-256 kunci publik tanpa akun login maupun alat khusus.
4. **Kesederhanaan Operasional (`15%`):** Dapat dijalankan di satu repositori Next.js + PostgreSQL tanpa layanan PKI terpisah.
5. **Jalur ke Skala (`10%`):** Mudah berevolusi bila kelak penerbit bukti meluas ke banyak kampus/institusi.

### 4. Alternatif & Matriks Evaluasi Berbobot

- **Alternatif A — Timpa Kunci / Flag `isRevoked` Tunggal:** Menyimpan satu boolean `isRevoked` tanpa membedakan `DEACTIVATED` vs `REVOKED` dan tanpa `revokedSince`.
- **Alternatif B (Dipilih) — Registri Berversi di PostgreSQL + Registri JSON Publik:** Menyimpan status `ACTIVE` / `DEACTIVATED` / `REVOKED`, `fingerprintSha256`, `deactivatedAt`, dan `revokedSince` di tabel `SigningKeyRecord`, dilengkapi endpoint publik `GET /api/v1/portofolio/keys` (*rate-limited*).
- **Alternatif C — Infrastruktur Mini-CA & Sertifikat X.509 Internal:** Membangun Root/Intermediate CA internal, penerbitan CSR, sertifikat X.509, dan CRL/OCSP (*materi Minggu 12*).

| Kriteria | Bobot | Alternatif A (Flag Tunggal) | **Alternatif B (Registri Berversi — Dipilih)** | Alternatif C (Mini-CA X.509) |
| :--- | :---: | :---: | :---: | :---: |
| Integritas Audit Portofolio Lama | 30% | 1 / 5 (0,30) | **5 / 5 (1,50)** | 5 / 5 (1,50) |
| Respons Kebocoran Kunci | 25% | 2 / 5 (0,50) | **5 / 5 (1,25)** | 5 / 5 (1,25) |
| Kemudahan Verifikasi Pihak Ketiga | 20% | 2 / 5 (0,40) | **4 / 5 (0,80)** | 3 / 5 (0,60) |
| Kesederhanaan Operasional | 15% | 5 / 5 (0,75) | **4 / 5 (0,60)** | 1 / 5 (0,15) |
| Jalur ke Skala | 10% | 1 / 5 (0,10) | **3 / 5 (0,30)** | 5 / 5 (0,50) |
| **Total Skor Berbobot** | **100%** | **2,05** | **4,45** | **4,00** |

### 5. Keputusan & Pemicu Tinjau Ulang

Memilih **Alternatif B (Registri Berversi + `GET /api/v1/portofolio/keys`)** karena memperoleh skor tertinggi (`4,45/5,00`), langsung menjawab kebutuhan rotasi rutin (`DEACTIVATED`) dan forensik kebocoran berbasis jam server (`revokedSince`), serta tidak menambah beban operasional layanan CA terpisah pada fase MVP.

**Pemicu Tinjau Ulang ke Alternatif C (X.509 / CA):** Evaluasi ulang wajib dilakukan apabila Studance membuka penerbitan tanda tangan digital ke **multi-kampus atau banyak penerbit independen** sehingga satu registri tunggal milik platform tidak lagi memadai sebagai akar kepercayaan (*trust anchor*).

### 6. Konsekuensi (Risiko Baru & Batas TLS)

- **Risiko Penyimpanan Kunci Privat:** File `security/keys/<kid>.pem` (`0o600`) di server aplikasi tetap berisiko jika host OS dikompromikan penuh. Mitigasi lanjutan pada `v1.0` adalah memindahkan kunci penandatanganan ke KMS/HSM.
- **Proteksi Akses Admin ke Registri:** Operasi rotasi dan pencabutan kunci menjadi target berisiko tinggi (sehingga wajib dikunci `requireRole('ADMIN')`, dicatat ke audit log berantai `crypto.key_rotated` / `crypto.key_revoked`, dan divalidasi dengan Zod `.strict()`).
- **Batas Perlindungan TLS 1.3:** **TLS 1.3 hanya melindungi kanal transport (*in-transit*)** antara klien/server saat halaman atau API diakses, **bukan bukti nirsangkal portofolio setelah data tersimpan (*at-rest*/luring)**. Karena itu tanda tangan `Ed25519` dan registri publik kunci tetap esensial agar keaslian bukti dapat diverifikasi ulang di masa depan bahkan setelah sesi TLS berakhir.

### 7. Bukti

- `tests/crypto/key-lifecycle.test.ts` — **`4/4` lulus** (vektor resmi RFC 8032 §7.1 TEST 1, pembangkitan & fingerprint SHA-256 kanonis, penolakan *path traversal*, matriks 5 status `evaluateProofAuditStatus`).
- `tests/integration/key-lifecycle-admin.test.ts` — **`6/6` lulus** (`B-POS-01` rotasi, `B-POS-02` `revokedSince`, `B-POS-03` registri publik tanpa `PRIVATE KEY`, `B-NEG-01` RBAC `403`, `B-NEG-02` `404`/`409`, `B-NEG-03` tanda tangan palsu → `RUSAK`).
- `tests/integration/pesanan-ed25519.test.ts` — **`5/5` lulus** (`ORD-POS-01` dan `ED25519-NEG-01..04`).
