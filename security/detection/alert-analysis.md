# ANALISIS DETEKSI KEAMANAN: TRUE POSITIVE VS FALSE POSITIVE (LANGKAH S-4 TUGAS 3 KKS)

**Produk:** Studance — Student-Exclusive Freelance & Micro-Project Marketplace  
**Milestone:** `sec-0.3` — Bagian B (Aturan Deteksi `DET-01..04`, Simulasi Serangan & Benign, dan Analisis TP/FP)  
**Acuan:** `docs/arsitektur.md`, `security/risk-register.md` (`R-01`, `R-02`, `R-04`, `R-05`, `R-06`), `security/detection/det-01..04*.yml`, `security/monitoring/provisioning/alerting/studance-rules.yml`, dan `security/detection/alert-evidence.txt`

---

## 1. Ringkasan Provisioning Alerting & Sumber Log (Anti-Duplikasi)

- **Grafana Alerting Provisioning:** 5 aturan alert (`DET-01`, `DET-02`, `DET-03`, `DET-04a`, `DET-04b`) berhasil dimuat oleh Grafana 11.6.0 (`Total Rules Loaded: 5`, nol error provisioning pada `studance-rules.yml`).
- **Pemisahan Aliran Log:**
  - `DET-01`, `DET-02`, `DET-04a`, dan `DET-04b` hanya membaca aliran **`service="app"`** (JSON `stdout` dari `security/runtime/audit-logger.ts`).
  - `DET-03` hanya membaca aliran **`service="proxy"`** (JSON akses `stdout` Caddy 2).
  - Dengan pemisahan ini, satu permintaan HTTP tidak pernah dihitung ganda antara `proxy` dan `app`.

---

## 2. Tabel Hasil Simulasi Nyata & Evaluasi True Positive vs False Positive

Simulasi dijalankan di Ubuntu WSL terhadap stack terisolasi `studance-s4` (`2026-12-25T13:29:02Z`–`13:29:04Z`), lalu diverifikasi lewat HTTP API Loki (`security/detection/alert-evidence.txt`).

| Rule ID | Skenario Uji | Angka LogQL Loki Aktual | Threshold Rule | Status Evaluasi | Klasifikasi & Catatan Teknis |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **`DET-01`** | **Benign** (`3×` salah ketik `/api/auth/sign-in/email`) | `3` (tergabung dlm `5` event sebelum *rate limit*) | `> 10` / `5m` | **Tidak Memicu Alert** | **True Negative (TN):** 3× salah ketik tidak melewati ambang `> 10`. |
| **`DET-01`** | **Attack** (`12×` burst login gagal setelah 3× benign) | `5` `auth.login_failed` + `10` HTTP `429` (di Caddy) | `> 10` / `5m` | **Ditahan Rate Limiter** | **Temuan Jujur:** Better Auth `rateLimit` (`max: 5` per 60s) langsung memblokir percobaan ke-6..15 dengan `HTTP 429` sebelum `hooks.after` mengeksekusi `auth.login_failed`. Akibatnya, `auth.login_failed` di Loki berhenti di angka `5` sementara Caddy mencatat `5× 401` + `10× 429`. |
| **`DET-02`** | **Attack** (`5×` `POST /api/v1/jasa` dengan `Origin: https://evil.example`) | **`5`** (`ip="172.20.0.1"`) | `> 3` / `10m` | **MEMICU ALERT (TP)** | **True Positive (TP):** Seluruh 5 permintaan ditolak `403` (`csrf.rejected`) dan `5 > 3` terdeteksi di Loki. |
| **`DET-03`** | **Attack** (`25×` probing `/.env`, `/wp-admin`, `/phpmyadmin`, `/etc/passwd`, `/config.php`, `/nonexistent-*`) | **`30`** (`request_remote_ip="172.20.0.1"`) | `> 20` / `5m` | **MEMICU ALERT (TP)** | **True Positive (TP):** 25 permintaan probing + 5 respons `404` lainnya dari sesi uji menghasilkan `30 > 20` di aliran `service="proxy"`. |
| **`DET-04a`** | **Pemisahan Sub-Rule** (`otp.verification_failed`) | `0` (query terpisah `event="otp.verification_failed"`) | `> 5` / `5m` | **Terisolasi** | Diverifikasi pada level kueri LogQL & provisioning rule terpisah (`det-04a-otp-verification-failed`) agar tidak bercampur dengan `DET-04b`. |
| **`DET-04b`** | **Pemisahan Sub-Rule** (`wallet.withdraw_requested`) | `0` (query terpisah `event="wallet.withdraw_requested"`) | `> 3` / `5m` | **Terisolasi** | Diverifikasi pada level kueri LogQL & provisioning rule terpisah (`det-04b-wallet-withdraw-anomaly`); tidak saling menjumlah dengan `DET-04a`. |

---

## 3. Analisis Potensi False Positive & Tuning Aturan

1. **Efek Rate Limiter pada `DET-01` (Tuning yang Direkomendasikan):**
   - Karena Better Auth membatasi `/sign-in/email` maksimal 5 kali per 60 detik per IP, penyerang yang mengirim burst cepat dari 1 IP akan menghasilkan `5× auth.login_failed` dan selebihnya `HTTP 429` pada Caddy.
   - **Rekomendasi Tuning:** Pertahankan `DET-01` (`auth.login_failed > 10` dalam `5m`) untuk mendeteksi serangan lambat (*low-and-slow* yang lolos jendela 60s rate limiter, misalnya 3 percobaan/menit selama 4 menit = 12), atau tambahkan aturan pendamping di proxy untuk lonjakan `status="429"` pada `/api/auth/sign-in/email`.
2. **NAT Bersama Wi-Fi Kampus (`DET-01` & `DET-03`):**
   - Mahasiswa yang mengakses Studance dari satu IP NAT kampus dapat menyumbang beberapa kegagalan login atau 404 secara bersamaan. Ambang `> 10` dalam `5m` (`DET-01`) dan `> 20` dalam `5m` (`DET-03`) dengan `for: 1m` mengurangi risiko *false positive* sesaat, sekaligus menjaga perilaku *benign* (3× salah ketik) tetap aman.
   - Selain itu, pada simulasi Docker/WSL2, Caddy mengabaikan header `X-Forwarded-For` palsu dari klien yang tidak dipercaya dan meneruskan IP peer TCP nyata (`172.20.0.1`), yang mencegah pemalsuan IP oleh penyerang (*IP spoofing*).
3. **Pemisahan `DET-04a` vs `DET-04b` (Pencegahan FP Agregasi Silang):**
   - Jika `otp.verification_failed` dan `wallet.withdraw_requested` digabung dalam satu kueri, mahasiswa yang gagal OTP 2× lalu menarik saldo 2× akan mencapai total `4` dan keliru memicu alert. Pemisahan menjadi dua rule Grafana (`det-04a` & `det-04b`) dan dua kueri LogQL terpisah menghilangkan potensi FP tersebut.
4. **Keterbatasan Simulasi `DET-04`:**
   - Pada simulasi tanpa sesi login aktif, endpoint `POST /api/v1/verifikasi/otp` mengembalikan `422` (validasi payload/rute) dan skrip tidak membuat akun/saldo dummy untuk `wallet.withdraw_requested`, sehingga `DET-04a` & `DET-04b` diverifikasi pada level pemisahan kueri LogQL dan provisioning rule Grafana. Pengujian *end-to-end* terautentikasi untuk OTP gagal dan `withdraw` telah tercakup di Vitest (`tests/integration/verifikasi-dan-akses.test.ts` dan `marketplace-ledger.test.ts`).
