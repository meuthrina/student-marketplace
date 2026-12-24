### RISK REGISTER & PENILAIAN RISIKO (NIST SP 800-30)

**Milestone:** Overhaul Menuju `sec-0.3` (Pekan 13 — Keamanan Jaringan & Data, Logging/Deteksi, & Respons Insiden)  
**Metodologi Standar:** NIST SP 800-30 (_Conducting Risk Assessments_), Shostack (_Threat Modeling_), CIS Benchmark  
**Acuan:** `docs/kebutuhan.md` (`K-01`–`K-12`), `security/asset-inventory.md` (`A-01`–`A-14`), `security/dfd.md`, dan `security/threat-model.md` (`T-01`–`T-14`)

---

### 1. Metodologi Skala Penilaian & Matriks Risiko

Sesuai panduan resmi Tugas 1 dan Tugas 2 Keamanan Komputasi dan Siber (KKS), penilaian tingkat risiko dirumuskan sebagai:

$$\text{Risk Level} = \text{Likelihood (L)} \times \text{Impact (I)}$$

#### A. Kriteria Skala Likelihood (Kemungkinan)

- **5 (Very High):** Dapat dieksploitasi dari internet tanpa akun dengan _tools_ otomatis; tidak ada _control_; atau ada _exploit_ publik.
- **4 (High):** Dapat dieksploitasi dari internet, cukup dengan akun biasa atau teknik yang terdokumentasi luas; _control_ lemah.
- **3 (Moderate):** Memerlukan kondisi tertentu atau pengetahuan tentang sistem; ada _control_ parsial.
- **2 (Low):** Memerlukan akses lokal atau _privilege_ tinggi; _control_ yang ada efektif untuk sebagian besar skenario.
- **1 (Very Low):** Hampir mustahil tanpa kombinasi beberapa kegagalan; _control_ berlapis sudah diterapkan dan diuji.

#### B. Kriteria Skala Impact (Dampak)

- **5 (Very High):** Seluruh data pribadi bocor/rusak, server diambil alih, atau layanan tidak dapat dipulihkan; kewajiban notifikasi UU PDP.
- **4 (High):** Data pribadi sebagian pengguna bocor/terubah; akun admin disalahgunakan; layanan mati berjam-jam.
- **3 (Moderate):** Data satu pengguna terdampak atau fungsi penting terganggu sementara; dapat dipulihkan dari _backup_.
- **2 (Low):** Gangguan kecil pada fungsi non-kritis; tidak ada data pribadi terdampak.
- **1 (Very Low):** Dampak dapat diabaikan (informasi publik atau tampilan terganggu sesaat).

#### C. Matriks Tingkat Risiko (_Risk Level_)

- **Very High (15–25):** Tangani segera; wajib masuk _risk_ prioritas (Penanganan Utama Tugas 1–3).
- **High (8–14):** Tangani pada tugas terdekat.
- **Moderate (4–7):** Rencanakan _control_; pantau.
- **Low (1–3):** Dapat diterima (_accept_) dengan alasan.

---

### 2. Tabel Risk Register & Proyeksi Kontrol (`sec-0.3`)

Seluruh risiko di bawah ini berstatus **`Planned (sec-0.3)`**. Kolom _Status Kontrol_, nama berkas implementasi aktual, skor _Akhir_, dan _Bukti Validasi_ akan diperbarui setelah kontrol diterapkan dan diuji pada Tugas 3.

| Risk ID  | Threat ID |   Status Kontrol    | Rencana Kontrol Utama (`sec-0.2` → `sec-0.3`)                                                                                                                                                                             | L (Awal $\rightarrow$ Akhir) | I (Awal $\rightarrow$ Akhir) |          Risk Level (Awal $\rightarrow$ Akhir)           |   Response   | Bukti Validasi yang Ditargetkan                                                                                  |
| :------: | :-------: | :-----------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------: | :--------------------------: | :------------------------------------------------------: | :----------: | :--------------------------------------------------------------------------------------------------------------- |
| **R-01** | **T-09**  | `Planned (sec-0.3)` | **Isolasi Jaringan DB & Backup 3-2-1:** Port PostgreSQL (`DS1`) tidak diekspos ke host (hanya jaringan internal Compose), _firewall default-deny_, serta backup 3-2-1 terjadwal dengan uji pemulihan berkala (`DS5`).     |  $4 \rightarrow \mathbf{1}$  |  $5 \rightarrow \mathbf{3}$  |  $20 \text{ (VH)} \rightarrow \mathbf{3 \text{ (Low)}}$  | **Mitigate** | Output `ss -tlpn`, aturan firewall, dan log uji _restore_ backup dengan catatan RTO/RPO.                         |
| **R-02** | **T-06**  | `Planned (sec-0.3)` | **Proteksi Dokumen KTM (UU PDP):** Simpan foto KTM di luar direktori publik (`DS3`), validasi _magic bytes_, serta akses baca hanya bagi pemilik & Admin terautentikasi (`F21`).                                          |  $4 \rightarrow \mathbf{1}$  |  $5 \rightarrow \mathbf{3}$  |  $20 \text{ (VH)} \rightarrow \mathbf{3 \text{ (Low)}}$  | **Mitigate** | Uji negatif akses langsung URL/API KTM oleh guest dan pengguna lain menghasilkan `401`/`403`.                    |
| **R-03** | **T-03**  | `Planned (sec-0.3)` | **Integritas Buku Besar Proteksi Dana:** Transaksi atomik di basis data untuk _checkout_, _ACC_, _refund_, dan _withdraw_, validasi skema server untuk nominal positif, serta larangan saldo negatif.                     |  $4 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{3}$  |  $16 \text{ (VH)} \rightarrow \mathbf{3 \text{ (Low)}}$  | **Mitigate** | Uji negatif manipulasi nominal (`<= 0`, melebihi saldo) dan uji _race condition_ gagal secara atomik.            |
| **R-04** | **T-14**  | `Planned (sec-0.3)` | **Manajemen Kunci & Secrets (`DS4`):** Seluruh _secrets_ autentikasi, kunci master simetris, dan kunci privat tanda tangan digital disimpan di luar repositori, izin berkas ketat (`0o600`), rotasi/pencabutan kunci.     |  $4 \rightarrow \mathbf{1}$  |  $5 \rightarrow \mathbf{3}$  |  $20 \text{ (VH)} \rightarrow \mathbf{3 \text{ (Low)}}$  | **Mitigate** | Pemindaian _secrets_ repo bersih (0 temuan) dan uji gagal tertutup saat izin berkas kunci terlalu terbuka.       |
| **R-05** | **T-10**  | `Planned (sec-0.3)` | **RBAC 3 Peran, Anti-IDOR & Hardening Runtime:** Penegakan otorisasi peran (`ADMIN`/Terverifikasi) dan filter kampus di lapisan otorisasi server, serta runtime kontainer _non-root_ dengan pembatasan hak akses OS.      |  $4 \rightarrow \mathbf{1}$  |  $5 \rightarrow \mathbf{3}$  |  $20 \text{ (VH)} \rightarrow \mathbf{3 \text{ (Low)}}$  | **Mitigate** | Uji negatif akses `/admin`, proyek lintas kampus, dan ubah data milik orang lain menghasilkan `403`.             |
| **R-06** | **T-01**  | `Planned (sec-0.3)` | **Hardening Autentikasi & Anti-Brute-Force:** _Password hashing_ lambat bergaram, kebijakan kata sandi NIST SP 800-63B-4, _rate limiting_ login, SSH _key-only_, dan log percobaan gagal.                                 |  $4 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{2}$  |  $16 \text{ (VH)} \rightarrow \mathbf{2 \text{ (Low)}}$  | **Mitigate** | Uji negatif login berulang memicu penolakan/_alert_ dan SSH password ditolak.                                    |
| **R-07** | **T-02**  | `Planned (sec-0.3)` | **TLS 1.3 & _Sealed Proposal Vault_:** Pemaksaan HTTPS/TLS 1.3 + HSTS, serta enkripsi proposal terautentikasi dengan _nonce_ unik, pengikatan konteks (AAD), dan penurunan subkunci HKDF.                                 |  $3 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{2}$  | $12 \text{ (High)} \rightarrow \mathbf{2 \text{ (Low)}}$ | **Mitigate** | Uji _bit-flip_ ciphertext, salah kunci, dan salah AAD ditolak secara _fail-closed_; header HSTS aktif.           |
| **R-08** | **T-04**  | `Planned (sec-0.3)` | **Audit Log Terstruktur & Respons Insiden:** Pencatatan log JSON _append-only_ tersinkron (`DS2`) untuk login, verifikasi, keputusan Admin, dan transaksi; aturan deteksi ($\ge 3$ skenario) & playbook NIST SP 800-61r3. |  $3 \rightarrow \mathbf{1}$  |  $3 \rightarrow \mathbf{2}$  | $9 \text{ (High)} \rightarrow \mathbf{2 \text{ (Low)}}$  | **Mitigate** | Bukti log JSON terstruktur tanpa _secrets_, hasil deteksi TP/FP, dan dokumentasi simulasi _tabletop_.            |
| **R-09** | **T-05**  | `Planned (sec-0.3)` | **Otorisasi Inbox `/chat` & _Request Scope_:** Pemeriksaan keanggotaan utas di sisi server (hanya pihak terkait & Admin Mediator saat sengketa) serta sanitasi XSS pesan.                                                 |  $4 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{2}$  |  $16 \text{ (VH)} \rightarrow \mathbf{2 \text{ (Low)}}$  | **Mitigate** | Uji negatif pengguna ketiga membaca/mengirim ke utas lain menghasilkan `403`.                                    |
| **R-10** | **T-07**  | `Planned (sec-0.3)` | **Penanganan Galat Produksi Aman:** `NODE_ENV=production`, pemetaan galat terstandar (RFC 9457 pada API) tanpa membocorkan _stack trace_ atau skema database (`DS1`).                                                     |  $3 \rightarrow \mathbf{1}$  |  $5 \rightarrow \mathbf{1}$  |  $15 \text{ (VH)} \rightarrow \mathbf{1 \text{ (Low)}}$  | **Mitigate** | Uji permintaan galat pada build produksi hanya mengembalikan pesan aman tanpa _stack trace_.                     |
| **R-11** | **T-08**  | `Planned (sec-0.3)` | **Pembatasan Laju & Ukuran Payload:** _Rate limiting_ di _reverse proxy_/middleware dan pembatasan ukuran unggahan berkas serta paginasi kueri basis data.                                                                |  $3 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{2}$  | $12 \text{ (High)} \rightarrow \mathbf{2 \text{ (Low)}}$ | **Mitigate** | Uji payload melebihi batas dan banjir permintaan ditolak dengan `413`/`429`.                                     |
| **R-12** | **T-11**  | `Planned (sec-0.3)` | **Keamanan OTP Verifikasi `.ac.id`:** OTP 6-digit dibangkitkan dengan CSPRNG, disimpan sebagai HMAC-SHA256, masa berlaku 15 menit, dan batas percobaan verifikasi.                                                        |  $3 \rightarrow \mathbf{1}$  |  $5 \rightarrow \mathbf{2}$  |  $15 \text{ (VH)} \rightarrow \mathbf{2 \text{ (Low)}}$  | **Mitigate** | Uji negatif OTP salah, kedaluwarsa, atau dipakai ulang ditolak secara _fail-closed_.                             |
| **R-13** | **T-12**  | `Planned (sec-0.3)` | **Validasi Unggahan Lampiran & _Deliverables_:** Pemeriksaan _allowlist_ ekstensi (`.pdf`, `.png`, `.jpg`), validasi _magic bytes_, nama berkas acak, dan penyimpanan _non-executable_ (`DS3`).                           |  $4 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{2}$  |  $16 \text{ (VH)} \rightarrow \mathbf{2 \text{ (Low)}}$  | **Mitigate** | Uji unggahan berkas skrip/eksekutabel yang disamarkan sebagai `.png`/`.pdf` ditolak server.                      |
| **R-14** | **T-13**  | `Planned (sec-0.3)` | **Tanda Tangan Digital Ed25519 untuk Portofolio:** Saat klien klik _ACC/Approve_, server menandatangani ringkasan transaksi + hash SHA-256 _deliverables_ dengan Ed25519 (`P3`) beserta verifikasi _fail-closed_.         |  $3 \rightarrow \mathbf{1}$  |  $4 \rightarrow \mathbf{2}$  | $12 \text{ (High)} \rightarrow \mathbf{2 \text{ (Low)}}$ | **Mitigate** | Uji negatif modifikasi 1 karakter ringkasan transaksi/_deliverables_ atau kunci dicabut menggagalkan verifikasi. |

---

### 3. Penetapan 5 Risiko Prioritas & Justifikasi Bisnis Studance

1. **R-01 (`T-09`) — Eksposur Basis Data & Ketiadaan Backup Teruji (`Skor Awal: 20 — Very High`)**
   - _Justifikasi:_ PostgreSQL (`A-09`) menyimpan seluruh data akun, katalog, proyek, `/chat`, dan buku besar transaksi. Jika port terekspos atau terjadi kerusakan tanpa backup 3-2-1 yang teruji (`A-14`), seluruh operasional Studance lumpuh.
   - _Target Kontrol (`sec-0.2` → `sec-0.3`):_ Isolasi jaringan internal Compose, _firewall default-deny_, dan backup 3-2-1 dengan uji _restore_ tercatat.

2. **R-02 (`T-06`) — Kebocoran Dokumen Foto KTM Mahasiswa (`Skor Awal: 20 — Very High`)**
   - _Justifikasi:_ Jalur verifikasi cadangan (`K-08`) memproses foto KTM (`A-02`) yang berisi data pribadi mahasiswa (NIM, nama, asal kampus) dan tunduk pada ketentuan UU PDP. Kebocoran berdampak serius secara hukum dan reputasi.
   - _Target Kontrol (`sec-0.3`):_ Penyimpanan terisolasi di luar direktori publik, validasi _magic bytes_, dan otorisasi akses baca ketat hanya untuk pemilik & Admin Validator.

3. **R-03 (`T-03`) — Manipulasi Buku Besar Proteksi Dana (`Skor Awal: 16 — Very High`)**
   - _Justifikasi:_ Inti kepercayaan transaksi Studance (`K-09`) bertumpu pada **Proteksi Dana (Dana Ditahan Sementara)** dan saldo `/dompet` (`A-06`). Manipulasi nominal atau _race condition_ dapat memicu pencairan ganda atau saldo negatif.
   - _Target Kontrol (`sec-0.3`):_ Transaksi atomik di basis data, validasi skema di sisi server, dan uji negatif manipulasi nominal/saldo.

4. **R-04 (`T-14`) — Pencurian _Secrets_ Aplikasi & Kunci Kriptografi (`Skor Awal: 20 — Very High`)**
   - _Justifikasi:_ Kebocoran _secrets_ autentikasi, kunci master simetris, atau kunci privat **Ed25519** (`A-10`, `A-11`) meruntuhkan seluruh jaminan kerahasiaan sesi, _Sealed Proposal Vault_, dan nirsangkal bukti portofolio.
   - _Target Kontrol (`sec-0.2` → `sec-0.3`):_ Penyimpanan di luar repositori (`DS4`), izin `0o600`, rotasi/pencabutan kunci, dan pemindaian _secrets_ di CI.

5. **R-05 (`T-10`) — _Broken Access Control_ (RBAC, Anti-IDOR & Lintas Kampus) (`Skor Awal: 20 — Very High`)**
   - _Justifikasi:_ Akun terpadu Studance (`K-07`) menaungi 3 peran hingga akses Administrator (`A-12`). Kegagalan otorisasi server memungkinkan pengguna biasa masuk ke `/admin`, memodifikasi jasa/proyek orang lain, atau membobol proyek **Khusus Internal Kampus**.
   - _Target Kontrol (`sec-0.2` → `sec-0.3`):_ Penegakan RBAC & kepemilikan objek di lapisan otorisasi server, _runtime_ kontainer _non-root_, dan uji negatif akses lintas peran/kampus.

---

### 4. Baseline Metrik Hardening (Diperbarui Saat Implementasi `sec-0.3`)

Bagian ini akan diisi ulang dengan bukti objektif terbaru (indeks Lynis, konfigurasi SSH, audit kontainer _non-root_, hasil pemindaian kerentanan image, dan SBOM) setelah seluruh kontrol `sec-0.3` selesai diterapkan dan diverifikasi pada repositori hasil perombakan.

---

### 5. Rencana Tahapan Kontrol Lanjutan (Selaras RPS KKS Revisi 2)

|             Target Milestone             | Fokus Mata Kuliah                                                                                                                                                                                        | Risiko yang Dituntaskan                                                                                                  |
| :--------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- |
|    **Tugas 3 — `sec-0.3` (Pekan 13)**    | Bagian A: Jaringan, TLS 1.3, Secrets, Validasi File, Backup 3-2-1<br>Bagian B: Logging JSON, Deteksi ($\ge 3$ skenario), Playbook NIST SP 800-61r3, Tabletop<br>Kripto: Ed25519 + Manajemen Siklus Kunci | `R-01` s.d. `R-14` (seluruh kontrol diuji sebelum & sesudah lalu status diperbarui ke `Mitigated` dengan bukti objektif) |
| **Final Project — `sec-1.0` (Pekan 16)** | Pemetaan MITRE ATT&CK ($\ge 2$ skenario), uji penetrasi terbatas (CVSS), kebijakan ISO/IEC 27001:2022 / NIST CSF 2.0, uji E2E rilis bersama `v1.0`                                                       | Verifikasi ulang seluruh risiko & pencatatan risiko residual akhir                                                       |
