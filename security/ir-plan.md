# RENCANA TANGGAP INSIDEN (INCIDENT RESPONSE PLAN) — STUDANCE

**Dokumen:** `security/ir-plan.md` — Tata Kelola Tanggap Insiden Ringkas & Operasional (Langkah S-5 Tugas 3 KKS)  
**Standar Acuan:** NIST SP 800-61r3, NIST CSF 2.0 (`DE`, `RS`, `RC`), RFC 3227, dan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (Pasal 46)  
**Acuan Proyek:** `docs/arsitektur.md`, `security/risk-register.md`, `security/data-classification.md`, dan `security/playbooks/PB-01..04.md`

---

## 1. Peran, Kontak & Wewenang Keputusan (RACI)

| Peran                                         | Penanggung Jawab                       | Kontak / Jalur Eskalasi                                    | Wewenang Keputusan (RACI)                                                                                                                                                                                                           |
| :-------------------------------------------- | :------------------------------------- | :--------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pengelola Teknis / _Incident Lead_**        | **Iman Dwi Satrio** (NIM: `105224029`) | Email internal proyek & tiket `/admin` / GitHub Issues     | **Responsible & Accountable (Teknis):** Menetapkan severity awal (`S1`–`S4`), mengisolasi akun/sesi/IP, menjalankan _playbook_ `PB-01..04`, mencabut kunci `Ed25519` (`revokeSigningKey`), serta memimpin preservasi bukti digital. |
| **Pemilik Produk / Eskalasi Keputusan Besar** | **Dosen Pengampu KKS `052353`**        | Email akademik Universitas Pertamina / saluran resmi kelas | **Accountable (Bisnis/Hukum):** Menyetujui penghentian seluruh layanan darurat (_full shutdown_), memutuskan pelaporan kegagalan pelindungan data pribadi (UU PDP 3×24 jam), dan menyetujui penutupan akhir insiden `S1`/`S2`.      |
| **Cadangan Teknis (_Backup Lead_)**           | **Admin Cadangan / Rekan Tim Lab**     | Kontak cadangan terdaftar di luar server                   | **Consulted / Backup:** Mengambil alih kendali teknis bila _Incident Lead_ berhalangan (_anti-Single Point of Failure_) dan melakukan _peer-review_ terhadap langkah pemulihan.                                                     |

---

## 2. Skala Severity & SLA Respons Awal

|     Severity      | Kriteria Insiden Studance                                                                                                                                                           |    SLA Respons Awal    | Eskalasi Wajib                                                                                 |
| :---------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------: | :--------------------------------------------------------------------------------------------- |
| **`S1` — Kritis** | Kebocoran data KTM/PII (`storage/ktm/`), kompromi akun `ADMIN` atau kunci privat `Ed25519`/`STUDANCE_MASTER_KEY`, korupsi buku besar _escrow_/dompet, atau layanan inti mati total. |      **≤ 1 jam**       | Wajib lapor ke Pemilik Produk dalam **≤ 1 jam**; pertimbangkan notifikasi UU PDP **3×24 jam**. |
| **`S2` — Tinggi** | Serangan _brute force_ login/OTP terarah yang menembus sebagian kontrol, percobaan akses `/admin` berulang (`DET-02`), atau anomali penarikan dompet (`DET-04b`).                   |      **≤ 4 jam**       | Lapor ringkas ke Pemilik Produk dalam **≤ 1 jam** bila berdampak ke akun/dana pengguna.        |
| **`S3` — Sedang** | Pemindaian path sensitif/burst 404 (`DET-03`) yang tertahan di perimeter Caddy, atau percobaan CSRF lintas situs terisolasi tanpa sesi sah.                                         |   **≤ 1 hari kerja**   | Dicatat di tiket insiden; evaluasi pemblokiran IP bila berulang.                               |
| **`S4` — Rendah** | Kesalahan ketik pengguna (_benign_), false positive ringan dari NAT kampus, atau _probe_ tunggal tidak berlanjut.                                                                   | **Dicatat & dipantau** | Rekap mingguan untuk _tuning_ threshold di `security/detection/`.                              |

---

## 3. Alur Preservasi Bukti Digital (RFC 3227)

Seluruh pengumpulan bukti mengikuti urutan volatilitas (_order of volatility_) dari yang paling cepat hilang ke yang persisten:

1. **Data Paling Volatile (Menit 0–15):**
   - Koneksi jaringan aktif & proses (`docker compose ps`, `ss -tlpn`, `docker stats --no-stream`).
   - Log stream langsung di memori/Loki (`query_range` LogQL `{job="studance"}` diekspor ke JSON sebelum retensi/rotasi).
2. **Log & State Container (Menit 15–30):**
   - Salinan `docker compose logs proxy app db` dan berkas rantai integritas `security/logs/audit.jsonl` (verifikasi integritas rantai dengan `verifyAuditLogChain()`).
3. **Disk & Arsip Persisten (Menit 30–60):**
   - Snapshot volume atau dump PostgreSQL (`pg_dump -Fc`) serta salinan arsip `storage/` terkait insiden.
4. **Integritas & _Chain of Custody_:**
   - Hitung checksum segera: `sha256sum <berkas-bukti> >> SHA256SUMS` dan simpan bukti di direktori _read-only_ di luar container terkompromi.

| ID Bukti | Waktu Pengumpulan (UTC) | Sumber / Kontainer                 | Deskripsi Singkat               | SHA-256 Checksum | Pengumpul       | Penerima / Lokasi Simpan   |
| :------- | :---------------------- | :--------------------------------- | :------------------------------ | :--------------- | :-------------- | :------------------------- |
| `EV-01`  | `YYYY-MM-DDTHH:MM:SSZ`  | Loki / `service="proxy"` & `"app"` | Ekspor JSON log rentang insiden | `<64-hex>`       | _Incident Lead_ | Vault bukti lokal (`0600`) |

---

## 4. Kewajiban Pelaporan & Komunikasi

- **Internal (S1–S2):** _Incident Lead_ wajib menyampaikan ringkasan awal (dampak, status _containment_, perkiraan waktu pemulihan) kepada **Pemilik Produk (Dosen Pengampu KKS `052353`)** paling lambat **1 jam** setelah insiden `S1`/`S2` terkonfirmasi.
- **Eksternal — UU No. 27 Tahun 2022 Pasal 46 (Kegagalan Pelindungan Data Pribadi):** Jika terjadi kegagalan pelindungan data pribadi (mis. kebocoran berkas KTM di `storage/ktm/` atau data akun `users`), pemberitahuan tertulis wajib disampaikan kepada **subjek data terdampak** dan **lembaga pengawas pelindungan data pribadi** paling lambat **3×24 jam (72 jam)** sejak diketahui, memuat: (a) data pribadi yang terungkap, (b) kapan dan bagaimana terungkap, serta (c) upaya penanganan dan pemulihan yang dilakukan.
