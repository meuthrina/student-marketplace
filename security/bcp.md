# RENCANA KELANGSUNGAN BISNIS (BUSINESS CONTINUITY PLAN) — STUDANCE

**Dokumen:** `security/bcp.md` — Business Impact Analysis (BIA), MTD, RTO, RPO & Prosedur Pemulihan (Langkah S-5 Tugas 3 KKS)  
**Standar Acuan:** NIST SP 800-34 Rev. 1 (*Contingency Planning Guide*) & NIST CSF 2.0 (`RC.RP`)  
**Acuan Proyek:** `docs/arsitektur.md`, `docs/kebutuhan.md`, `security/backup-restore.md`, `security/data-classification.md`, dan `scripts/backup-studance.sh`

---

## 1. Business Impact Analysis (BIA) & Target Pemulihan (MTD, RTO, RPO)

| No | Kelompok Proses Bisnis Studance | Dampak Jika Terganggu | MTD | RTO | RPO | Strategi Pemulihan & Backup |
| :-: | :--- | :--- | :---: | :---: | :---: | :--- |
| **1** | **Escrow, Dompet & Pesanan Aktif** (`Order`, `Wallet`, `WalletTransaction`, `DisputeTicket`, `storage/deliverables/`) | Dana *escrow* tertahan, pencairan `ACC`/`withdraw` terhenti, kepercayaan klien & mahasiswa menurun langsung. | **24 jam** | **4 jam** | **24 jam** | Backup harian terenkripsi `age` via `scripts/backup-studance.sh` (`pg_dump -Fc` + `storage/`), dipulihkan ke DB bersih memakai `age -d -i` + `pg_restore --no-owner`. *Catatan:* bila target RPO diperketat ke `6 jam` di produksi, jadwal cron backup wajib dinaikkan menjadi **4×/hari**. |
| **2** | **Autentikasi, Verifikasi `.ac.id`/KTM & Portofolio `Ed25519`** (`User`, `StudentVerification`, `CompletionProof`, `SigningKeyRecord`, `storage/ktm/`) | Pengguna tidak dapat login/verifikasi kampus; verifikasi portofolio publik dan pencabutan kunci darurat terganggu. | **24 jam** | **8 jam** | **24 jam** | Pulihkan tabel autentikasi/kunci dari arsip `.tar.gz.age`, pasang kunci privat `Ed25519` dari vault luar repo (`security/keys/` `0600`), atau rotasi kunci baru di `/admin`. |
| **3** | **Katalog Publik & Panel Admin** (`/cari-jasa`, `/cari-proyek`, `/admin`) | *Guest browsing* dan moderasi/validasi Admin tertunda sementara tanpa menghentikan data transaksi historis. | **72 jam** | **24 jam** | **24 jam** | Bangun ulang image `app` & `proxy` via `docker compose up -d --build`, lalu hubungkan kembali ke DB & `storage/` yang sudah terverifikasi. |

---

## 2. Uji Konsistensi RTO/RPO Terhadap Bukti Nyata (`security/backup-restore.md`)

- **Hasil Uji Pemulihan Laboratorium (`2026-12-25T11:17:52Z`, `security/backup-restore.md`):**
  - Ukuran arsip terenkripsi `age`: `4.172 byte` (`studance-backup-20261225T111752Z.tar.gz.age`, SHA-256 terverifikasi `OK`).
  - Durasi backup (`pg_dump -Fc` + `tar` + `age -R`): **`372 ms` (`0,37 detik`)**.
  - Durasi restore (`age -d -i` + `tar -xzf` + `pg_restore --no-owner --exit-on-error`): **`292 ms` (`0,29 detik`)**.
  - Verifikasi integritas: seluruh baris tabel uji (`users=3`, `services=2`, `orders=1`) dan hash SHA-256 berkas `storage/ktm/synthetic-ktm-001.bin` cocok 100%.
- **Analisis Jujur Ketercapaian RTO `4 jam` & RPO `24 jam`:**
  - Waktu teknis dekripsi & `pg_restore` untuk dataset uji hanya `292 ms`, jauh di bawah batas **RTO `4 jam`**.
  - Namun dalam insiden nyata, **RTO `4 jam` mencakup seluruh rangkaian operasional**: (1) deteksi & triage awal (`≤ 30–60 menit`), (2) *containment* & preservasi bukti forensik (`~30–45 menit`), (3) pengambilan kunci privat `age` offline, dekripsi, `pg_restore`, dan pemulihan `storage/` (`~15–45 menit` bergantung ukuran data), serta (4) verifikasi integritas (`SHA-256`, cek izin `uid=1001`, dan uji fungsi inti) sebelum proxy Caddy dibuka kembali.
  - **RPO `24 jam`** konsisten dengan jadwal backup harian; transaksi yang terjadi di antara backup terakhir dan saat kegagalan berpotensi hilang hingga maksimal 24 jam kecuali *Write-Ahead Log* (WAL) archiving ditambahkan pada fase pengembangan berikutnya.

---

## 3. Prosedur Pemulihan Ringkas (Recovery Sequence)

1. **Verifikasi Isolasi:** Pastikan sumber kompromi telah dihentikan (`docker compose down` atau isolasi container terdampak) dan bukti digital diamankan sesuai `security/ir-plan.md`.
2. **Validasi Arsip Backup:** Periksa checksum `sha256sum -c SHA256SUMS` pada arsip `.tar.gz.age` terakhir yang bersih.
3. **Dekripsi & Restore Database:** Ambil kunci privat `age` dari penyimpanan offline, jalankan `age -d -i backup-key.txt`, ekstrak `bundle.tar.gz`, pulihkan database via `pg_restore --no-owner --exit-on-error`, dan terapkan ulang `security/config/postgres-least-privilege.sql` bila membuat database baru.
4. **Pemulihan `storage/` & Rotasi Kredensial:** Kembalikan berkas `storage/` dengan izin ketat (`0700` direktori / `0600` berkas, pemilik sesuai `uid=1001`), lalu rotasi secrets (`BETTER_AUTH_SECRET`, `db_password`, atau `Ed25519` bila perlu) sebelum mengaktifkan kembali `compose.yaml`.
5. **Uji Asap (*Smoke Test*) & Pembukaan Layanan:** Pastikan `GET https://studance.test`, login, dan verifikasi portofolio `Ed25519` berjalan normal sebelum menyatakan layanan pulih.
