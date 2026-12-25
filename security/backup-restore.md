# STRATEGI BACKUP 3-2-1-1-0 & BUKTI UJI PEMULIHAN `age` (LANGKAH S-2 TUGAS 3 KKS)

**Produk:** Studance — Student-Exclusive Freelance & Micro-Project Marketplace  
**Milestone:** `sec-0.3` — Bagian A (Backup Terenkripsi & Uji Pemulihan)  
**Acuan:** `docs/arsitektur.md`, `security/risk-register.md` (`R-01`, `R-04`), `security/data-classification.md`, dan `scripts/backup-studance.sh`

---

## 1. Strategi Backup 3-2-1-1-0

| Prinsip | Penerapan pada Studance |
| :---: | :--- |
| **3** Salinan Data | (1) Database PostgreSQL & `storage/` aktif, (2) Arsip backup lokal terenkripsi (`~/.studance-backup/`), (3) Salinan eksternal/offline (cloud bucket privat / media fisik terenkripsi). |
| **2** Media Berbeda | Disk SSD/volume Docker server + penyimpanan terpisah (object storage atau drive eksternal). |
| **1** Salinan *Off-site* | Salinan arsip `.tar.gz.age` di luar host utama. |
| **1** Salinan *Immutable / Offline* | Arsip terenkripsi + **kunci privat `age` disimpan offline** di luar server (server hanya memiliki public key `backup-recipients.txt`). |
| **0** Galat Pemulihan | Verifikasi checksum `SHA256SUMS` dan uji pemulihan (*restore test*) berkala seperti tercatat di Bagian 3. |

- **Alat Enkripsi:** **`age` v1.4.0** (secara default `age-keygen` v1.4 membangkitkan kunci publik *post-quantum hybrid* `age1pq1...`).
- **Retensi:** Skrip [`scripts/backup-studance.sh`](file:///d:/Career%20Database/04%20Projects/Academic/student-marketplace/scripts/backup-studance.sh) mencantumkan perintah rotasi 14 hari (`find "$BACKUP_DIR" -maxdepth 1 -name 'studance-backup-*.tar.gz.age' -type f -mtime +14 -delete`).

---

## 2. Pemisahan Kunci Publik vs Kunci Privat `age`

- **Di Server/VM:** Hanya berkas **public key** (`backup-recipients.txt`) yang diizinkan berada di server sehingga proses backup otomatis dapat mengenkripsi arsip baru, tetapi kompromi server **tidak** dapat mendekripsi arsip backup lama.
- **Di Luar Server (Offline):** Berkas **private key** (`backup-key.txt`) disimpan terpisah dari repositori dan server. Pola `*.age`, `backup-key*.txt`, dan `backups/` telah dimasukkan ke `.gitignore`.

---

## 3. Hasil Uji Pemulihan (*Restore Test*) Nyata di Ubuntu WSL

- **Tanggal Uji:** 25 Desember 2026 (`2026-12-25T11:17:52Z`)
- **Lingkungan:** Container sementara `postgres:17-alpine` (`studance-s2-pg-test`), `age v1.4.0`, `age-keygen v1.4.0`
- **Lokasi Kunci Uji Sementara:** `/tmp/studance-s2-test/backup-key.txt` (di luar repo, **telah dihapus** setelah uji selesai)
- **Nama Berkas Backup:** `studance-backup-20261225T111752Z.tar.gz.age` (`4.172 byte`)
- **Checksum SHA-256:** `6831396a95da5eba17ffbdbee823d18adf68442134ac2760883a42d137cbd2c6` (`OK`)

### Pengukuran Waktu Aktual (RTO Laboratorium)

| Tahap | Waktu Mulai (UTC) | Waktu Selesai (UTC) | Durasi Aktual | Perintah Utama |
| :--- | :---: | :---: | :---: | :--- |
| **Backup & Enkripsi** | `2026-12-25T11:17:52Z` | `2026-12-25T11:17:52Z` | **`372 ms` (`0,37 s`)** | `pg_dump -Fc` + `tar -czf` + `age -R` + `sha256sum` |
| **Dekripsi & Restore** | `2026-12-25T11:17:52Z` | `2026-12-25T11:17:52Z` | **`292 ms` (`0,29 s`)** | `age -d -i` + `tar -xzf` + `pg_restore --no-owner --exit-on-error` |

### Verifikasi Integritas Data (Asal vs Hasil Restore)

| Objek yang Diverifikasi | Asal (`studance_db` / `storage/`) | Hasil Restore (`studance_restored` / `restored-storage/`) | Status |
| :--- | :---: | :---: | :---: |
| Tabel `users` | `3` baris | `3` baris | **COCOK** |
| Tabel `services` | `2` baris | `2` baris | **COCOK** |
| Tabel `orders` | `1` baris | `1` baris | **COCOK** |
| Berkas `storage/ktm/synthetic-ktm-001.bin` (SHA-256) | `3e43eef210da837f1962b805debc826fa29f3c63164933b2efa36409057f4916` | `3e43eef210da837f1962b805debc826fa29f3c63164933b2efa36409057f4916` | **COCOK** |

### Kendala & Perbaikan
- **`pg_dump`/`pg_restore` di Host WSL:** Paket `postgresql-client` belum terpasang di OS host WSL, sehingga skrip `scripts/backup-studance.sh` menjalankan `pg_dump`/`pg_restore` langsung melalui `docker exec` pada container PostgreSQL 17. Keuntungannya, versi klien dan server selalu identik.
- **Pembersihan Pasca-Uji:** Container sementara `studance-s2-pg-test` dan direktori `/tmp/studance-s2-test/` (kunci privat uji & arsip `.age`) telah dihapus seluruhnya via `trap cleanup EXIT`.

---

## 4. Jadwal Uji Pemulihan Berikutnya

- **Frekuensi:** Minimal 1 kali per milestone besar (atau bulanan pada operasional produksi).
- **Uji Berikutnya:** Pra-rilis Final Project **`sec-1.0`** dengan dataset `studance_dev` penuh untuk mengukur ulang RTO/RPO realistis pada ukuran arsip yang lebih besar.
