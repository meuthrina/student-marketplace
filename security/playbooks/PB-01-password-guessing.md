# PLAYBOOK PB-01: PENANGANAN BRUTE FORCE / PASSWORD GUESSING LOGIN

**Identitas:** `PB-01` | **Pemicu:** `DET-01` (`security/detection/det-01-password-guessing.yml`)  
**Pemetaan:** MITRE ATT&CK `T1110.001` (*Password Guessing*) | Risk ID `R-04`, `R-06` | NIST CSF 2.0 `DE.CM`, `RS.MI`, `RC.RP`  
**Acuan:** `docs/arsitektur.md`, `security/ir-plan.md`, `lib/auth/index.ts`, dan `security/detection/alert-analysis.md`

---

## 1. Peran & Wewenang
- **Pelaksana Utama:** *Incident Lead* (Iman Dwi Satrio) — verifikasi IP, cek dampak akun, dan aktifkan blokir sementara.
- **Eskalasi:** Pemilik Produk (Dosen Pengampu KKS `052353`) — bila ditemukan akun berhasil ditembus (*account takeover*).

## 2. Triage & Aturan Severity
- **`S3` (Sedang):** Lonjakan percobaan gagal yang seluruhnya ditahan oleh *rate limiter* (`HTTP 429`) dan tidak ada `auth.login_success` dari IP tersebut.
- **`S2` (Tinggi):** Terjadi `auth.login_failed > 10` (serangan *low-and-slow* lintas jendela 60s) dari satu IP/subnet tanpa keberhasilan masuk.
- **`S1` (Kritis):** Terdeteksi pola `auth.login_failed` berulang diikuti `auth.login_success` pada akun target (indikasi kompromi akun).

## 3. Analisis (Sumber Log & Query LogQL)
- **Sumber Primer (`service="app"`):** Hitung kegagalan login dari `audit-logger.ts`:
  ```logql
  sum by (ip) (count_over_time({job="studance", service="app"} | json | event="auth.login_failed" [5m]))
  ```
- **Korelasi Rate Limiter (`service="proxy"`):** Berdasarkan temuan nyata S-4 (`alert-evidence.txt`), *rate limiter* Better Auth (`max: 5` per 60s) memblokir percobaan ke-6 dst. dengan `HTTP 429` sebelum `hooks.after` berjalan (`5× 401` + `10× 429`). Periksa juga burst `429` di Caddy:
  ```logql
  sum by (request_remote_ip, status) (count_over_time({job="studance", service="proxy"} | json | request_uri="/api/auth/sign-in/email" | status=~"401|429" [5m]))
  ```

## 4. Decision Point (Kriteria × Tindakan Disetujui)

| Kondisi Hasil Analisis | Keputusan & Tindakan Disetujui |
| :--- | :--- |
| **NAT Kampus / *Benign* (≤ 3× gagal lalu sukses)** | Tidak dilakukan pemblokiran; catat sebagai `S4` dan tutup tiket. |
| **Burst `429` / `auth.login_failed > 10` tanpa login sukses** | Tetapkan `S2`/`S3`; blokir sementara IP sumber di firewall/`ufw` atau perimeter proxy selama 1 jam; simpan log bukti + SHA-256. |
| **Terdapat `auth.login_success` setelah rentetan gagal** | Tetapkan **`S1`**; cabut seluruh sesi aktif akun terdampak di tabel `sessions`, wajibkan reset kata sandi, dan eskalasi ke Pemilik Produk ≤ 1 jam. |

## 5. Komunikasi, Pemulihan & Penutupan (*Exit Criteria*)
- **Komunikasi:** Jika akun pengguna terdampak (`S1`), beri tahu pemilik akun untuk mengganti kata sandi dan periksa riwayat transaksi `/dompet`.
- **Exit Criteria:** Tidak ada lagi burst `401`/`429` dari IP sumber selama 30 menit, sesi akun terdampak sudah dicabut, dan bukti log tersimpan di arsip insiden.
