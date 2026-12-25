# LAPORAN SIMULASI HIBRIDA TABLETOP & AFTER ACTION REPORT (LANGKAH S-5 TUGAS 3 KKS)

**Dokumen:** `security/tabletop-report.md`  
**Skenario:** *"Kompromi Akun Admin & Dugaan Kebocoran Data KTM Menjelang Pencairan Escrow"*  
**Standar Acuan:** NIST SP 800-84 (*Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities*), NIST SP 800-61r3, NIST SP 800-34 Rev. 1, RFC 3227, dan UU No. 27 Tahun 2022 (Pasal 46)  
**Acuan Bukti Nyata:** `security/detection/alert-evidence.txt`, `security/detection/alert-analysis.md`, `security/backup-restore.md`, `security/ir-plan.md`, `security/bcp.md`, `security/playbooks/PB-01..04.md`, dan `lib/crypto/README.md`

---

## 1. Informasi Pelaksanaan Latihan

- **Tanggal Latihan:** 25 Desember 2026 (Sesi Hibrida: Eksekusi Teknis di Ubuntu WSL + *Tabletop Walkthrough* Playbook)
- **Peserta & Peran:**
  - **Incident Lead / Fasilitator Teknis:** Iman Dwi Satrio
  - **Eskalasi / Pemilik Produk (Simulasi Peran):** Dosen Pengampu KKS `052353`
  - **Cadangan Teknis:** Admin Cadangan Lab
- **Tujuan Latihan:** Menguji kesiapan alur deteksi (`DET-01..04`), *decision point* pada `PB-01..04`, mekanisme pencabutan kunci `Ed25519` (`revokeSigningKey`), pengambilan keputusan notifikasi UU PDP 3×24 jam, serta ketercapaian **RTO `4 jam`** & **RPO `24 jam`** melalui *restore test* backup `age`.

---

## 2. Kronologi 5 Inject Berurutan (Timestamp UTC dari Bukti Nyata)

| Inject | Waktu UTC | Kejadian / Pemicu | Triage & Severity | Tindakan *Containment* & Pemulihan (Mengacu Playbook & Bukti Nyata) |
| :---: | :---: | :--- | :---: | :--- |
| **Inject 1** | `2026-12-25T13:29:03Z` – `13:29:04Z` | **`DET-03` Path Probing pada `studance.test`:** Terdeteksi `25×` probing path sensitif (`/.env`, `/wp-admin`, `/phpmyadmin`, `/etc/passwd`, `/config.php`, `/nonexistent-probe-*`) dengan total **`30`** event `404` pada `service="proxy"` (`alert-evidence.txt`). | `PB-03` — **`S3` (Sedang)** | Seluruh probing dijawab `404` oleh Caddy tanpa akses ke `app`/`db`. Dilakukan verifikasi isolasi jaringan (`backend internal: true`, port `3000`/`5432` `Connection refused` pada `scan-after.txt`) dan pencatatan IP sumber (`172.20.0.1`) untuk pemblokiran perimeter. |
| **Inject 2** | `2026-12-25T13:29:02Z` – `13:29:03Z` | **`DET-01` Brute-Force Login & Efek Rate Limiter:** Terjadi `3×` gagal login (*benign*) diikuti `12×` burst login gagal ke `/api/auth/sign-in/email`. Loki mencatat **`5`** event `auth.login_failed` pada `service="app"`, sementara Caddy mencatat **`5× 401` + `10× 429`** (`alert-evidence.txt`). | `PB-01` — **`S2` (Tinggi)** | *Rate limiter* Better Auth (`max: 5 / 60s`) terbukti menahan percobaan ke-6..15 dengan `HTTP 429` sebelum `hooks.after` berjalan. Sesuai `PB-01`, IP sumber diblokir sementara dan log `proxy` + `app` diamankan sesuai urutan volatilitas RFC 3227. |
| **Inject 3** | `2026-12-25T13:29:03Z` | **`DET-02` Percobaan Akses `/admin` / CSRF & Dugaan Kompromi Kunci `Ed25519`:** Terdeteksi **`5`** event `csrf.rejected` (`HTTP 403`) pada `POST /api/v1/jasa` (`5 > 3`, `alert-evidence.txt`), disimulasikan eskalasi kecurigaan kebocoran kunci privat `Ed25519` menjelang pencairan *escrow*. | `PB-02` — **`S1` (Kritis)** | Eksekusi **`revokeSigningKey`** di `/admin` (teruji pada lingkungan uji terpisah `tests/integration/key-lifecycle-admin.test.ts`, skenario `[B-POS-02]`): mencatat timestamp `revokedSince` sehingga bukti sebelum insiden tetap `SAH_SEBELUM_CABUT`, sedangkan bukti pada/setelah `revokedSince` ditolak *fail-closed* sebagai `MENCURIGAKAN`; kunci `ACTIVE` baru dibangkitkan via `rotateSigningKey`. |
| **Inject 4** | `2026-12-25T13:30:00Z` *(simulasi tabletop)* | **Dugaan Kebocoran Berkas KTM Mahasiswa (`storage/ktm/`):** Ditemukan indikasi akses tidak sah pada direktori penyimpanan foto KTM sebelum rotasi kunci. | `PB-03` & `ir-plan.md` — **`S1` (Kritis)** | *Incident Lead* melaporkan insiden ke **Pemilik Produk (Dosen Pengampu KKS `052353`)** dalam **≤ 1 jam**. Pemilik Produk menyetujui pengaktifan prosedur notifikasi **UU PDP Pasal 46 (≤ 3×24 jam)** kepada mahasiswa terdampak dan lembaga pengawas, serta memverifikasi apakah berkas KTM di `storage/ktm/` terenkripsi `AES-256-GCM` + AAD (`ktm\|user:{id}\|req:{id}`). |
| **Inject 5** | `2026-12-25T11:17:52Z` *(acuan uji S-2)* | **Uji Pemulihan Backup Terenkripsi `age` & Verifikasi `storage/`:** Pemulihan database & `storage/` dari arsip `studance-backup-20261225T111752Z.tar.gz.age` (`4.172` byte, SHA-256 `6831396a...cbd2c6`). | `bcp.md` & `PB-03` — **Pemulihan** | Dekripsi `age -d -i` + `tar -xzf` + `pg_restore --no-owner --exit-on-error` selesai dalam **`292 ms` (`0,29 s`)**. Jumlah baris tabel (`users=3`, `services=2`, `orders=1`) dan hash SHA-256 berkas sintetis `storage/ktm/synthetic-ktm-001.bin` (`3e43eef2...057f4916`) cocok 100%. **Evaluasi:** **RTO `4 jam` dan RPO `24 jam` TERCAPAI** untuk dataset uji, dengan catatan waktu operasional penuh di produksi mencakup triage, pengambilan kunci offline, restore dataset penuh, dan verifikasi izin `uid=1001`. |

---

## 3. After Action Report (AAR)

### A. Hal yang Berjalan Baik
1. **Segmentasi & Pertahanan Perimeter Efektif:** Reverse proxy Caddy + jaringan `backend internal: true` memblokir akses langsung ke port `3000` & `5432` (`scan-after.txt`), dan CSRF `validateSameOrigin` menolak 5/5 serangan lintas situs (`HTTP 403`).
2. **Pemisahan Aliran Log & Aturan Deteksi Bebas Duplikasi:** `DET-01`/`02`/`04` (`service="app"`) dan `DET-03` (`service="proxy"`) terpisah bersih di Loki, serta `DET-04a` vs `DET-04b` tidak saling menjumlah.
3. **Mekanisme Kriptografi *Fail-Closed* & Restore `age`:** `revokeSigningKey` memisahkan bukti sah historis vs mencurigakan, dan backup terenkripsi `age` (dengan kunci privat terpisah dari server) pulih dalam `292 ms` tanpa kehilangan integritas.

### B. 3 Celah Nyata yang Ditemukan & Rencana Perbaikan Konkret

| No | Celah Nyata yang Ditemukan Saat Latihan | Dampak Risiko | Rencana Perbaikan Konkret | Penanggung Jawab | Tenggat |
| :-: | :--- | :--- | :--- | :---: | :---: |
| **1** | **`DET-01` hanya menghitung `auth.login_failed` di `service="app"`:** Pada burst cepat (`12×`), *rate limiter* Better Auth menahan percobaan ke-6 dst. dengan `HTTP 429` sebelum `hooks.after` berjalan, sehingga counter `app` berhenti di `5` (di bawah threshold `> 10`). | Serangan *brute force* berkecepatan tinggi bisa tidak memicu alert `DET-01` meski ditahan di `429`. | Tambahkan aturan pendamping pada `studance-rules.yml` untuk lonjakan `status="429"` pada `/api/auth/sign-in/email` di `service="proxy"`, atau turunkan ambang `DET-01` menjadi `> 4` untuk menangkap batas *rate limiter*. | Iman Dwi Satrio (*Incident Lead*) | Pra-rilis `sec-1.0` (Pekan 16) |
| **2** | **`PB-03` baru memuat garis besar isi notifikasi UU PDP 3×24 jam**, belum menyediakan templat surat pemberitahuan siap pakai & *checklist* bukti lampiran. | Memperlambat penyusunan pemberitahuan resmi saat terjadi insiden `S1` yang berpacu dengan batas waktu 72 jam. | Tambahkan templat surat pemberitahuan resmi UU PDP Pasal 46 siap isi ke lampiran `PB-03` / `ir-plan.md`. | Iman Dwi Satrio & Pemilik Produk | Pra-rilis `sec-1.0` (Pekan 16) |
| **3** | **Otomasi cron & verifikasi izin `storage/` pasca-restore:** `scripts/backup-studance.sh` belum dijadwalkan via cron/systemd timer dan pemulihan `storage/` ke host produksi masih membutuhkan penyesuaian kepemilikan UID `1001` secara manual. | Risiko backup harian terlewat atau error izin baca/tulis pada kontainer `app` (`uid=1001`) setelah *restore*. | Pasang cron/systemd timer harian untuk `backup-studance.sh` (dengan rotasi 14 hari aktif) serta tambahkan langkah `chown -R 1001:1001` pada runbook `backup-restore.md` & skrip restore. | Iman Dwi Satrio (*Incident Lead*) | Pra-rilis `sec-1.0` (Pekan 16) |
