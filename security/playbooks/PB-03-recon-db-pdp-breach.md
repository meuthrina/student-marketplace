# PLAYBOOK PB-03: RECONNAISSANCE, PEMULIHAN BASIS DATA & PELANGGARAN DATA UU PDP

**Identitas:** `PB-03` | **Pemicu:** `DET-03` (`security/detection/det-03-recon-path-probing.yml`) atau insiden integritas DB / kebocoran `storage/ktm/`  
**Pemetaan:** MITRE ATT&CK `T1046` (*Network Service Discovery*) | Risk ID `R-01`, `R-02` | NIST CSF 2.0 `DE.CM`, `RS.CO`, `RC.RP` | UU PDP Pasal 46  
**Acuan:** `docs/arsitektur.md`, `security/ir-plan.md`, `security/bcp.md`, `security/backup-restore.md`, `security/data-classification.md`, dan `Caddyfile`

---

## 1. Peran & Wewenang
- **Pelaksana Utama:** *Incident Lead* (Iman Dwi Satrio) — verifikasi isolasi jaringan (`backend internal: true`), pemblokiran IP pemindai, dan eksekusi pemulihan backup `age`.
- **Eskalasi:** Pemilik Produk (Dosen Pengampu KKS `052353`) — wajib menyetujui penghentian layanan darurat dan pengiriman notifikasi resmi **UU PDP 3×24 jam**.

## 2. Triage & Aturan Severity
- **`S3` (Sedang):** Probing path sensitif (`/.env`, `/wp-admin`, `/phpmyadmin`, `/etc/passwd`) `> 20` dalam `5m` yang seluruhnya dijawab `403`/`404` oleh Caddy tanpa akses berhasil ke container `app`/`db`.
- **`S1` (Kritis):** Ditemukan celah/eksploitasi berhasil pada `app` atau `db`, korupsi basis data yang memerlukan *restore*, atau dugaan kebocoran berkas data pribadi (mis. foto KTM di `storage/ktm/` atau tabel `users`).

## 3. Analisis (Sumber Log & Query LogQL)
```logql
sum by (request_remote_ip, status) (count_over_time({job="studance", service="proxy"} | json | status=~"403|404" [5m]))
```
Periksa pula status segmentasi jaringan (`docker network inspect`, `ss -tlpn`) untuk memastikan port `3000` dan `5432` tetap tertutup dari host (`security/firewall-rules.md`).

## 4. Decision Point (Kriteria × Tindakan Disetujui)

| Kondisi Hasil Analisis | Keputusan & Tindakan Disetujui |
| :--- | :--- |
| **Probing eksternal tertahan `403`/`404` di Caddy** | Tetapkan `S3`; blokir sementara `request_remote_ip` di firewall host, pastikan `security/secrets/` dan `.env` tidak pernah berada di `public/`. |
| **Korupsi / kegagalan basis data atau `storage/`** | Tetapkan **`S1`**; ikuti runbook **`security/backup-restore.md`** (verifikasi `SHA256SUMS`, dekripsi `age -d -i`, `pg_restore --no-owner --exit-on-error`, pulihkan `storage/`, uji integritas sebelum membuka layanan). |
| **Dugaan kebocoran data pribadi (KTM / `users` / `wallets`)** | Tetapkan **`S1`**; isolasi kontainer terdampak, kumpulkan bukti sesuai RFC 3227, eskalasi ke Pemilik Produk ≤ 1 jam, dan jalankan prosedur notifikasi **UU PDP Pasal 46 (≤ 3×24 jam)**. |

## 5. Garis Besar Notifikasi Kegagalan Pelindungan Data Pribadi (UU PDP 3×24 Jam)
Jika insiden memenuhi kriteria kebocoran data pribadi (UU No. 27 Tahun 2022 Pasal 46), surat pemberitahuan tertulis wajib dikirim paling lambat **72 jam** kepada subjek data terdampak dan lembaga pengawas, minimal memuat:
1. **Identitas Pengendali Data & Kontak:** Tim Pengelola Studance (Program Studi Ilmu Komputer, Universitas Pertamina) + kontak resmi penanganan insiden.
2. **Jenis Data Pribadi yang Terungkap:** Misalnya nama, email `.ac.id`, NIM, atau dokumen verifikasi KTM (jelaskan secara spesifik data apa saja yang terdampak dan yang tetap aman/terenkripsi).
3. **Waktu & Kronologi Terungkapnya Insiden:** Timestamp UTC deteksi awal, vektor akses, dan cakupan waktu paparan.
4. **Upaya Penanganan & Pemulihan:** Langkah isolasi jaringan/sesi, pencabutan/rotasi kunci, pemulihan sistem, serta imbauan mitigasi bagi pengguna (mis. ganti kata sandi dan waspadai *phishing*).

## 6. Exit Criteria
- IP penyerang diblokir, integritas DB & `storage/` terverifikasi pasca-pemulihan, dan bila berlaku, draf notifikasi UU PDP telah disetujui dan dikirim dalam batas 3×24 jam.
