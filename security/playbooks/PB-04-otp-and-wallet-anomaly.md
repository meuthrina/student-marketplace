# PLAYBOOK PB-04: ANOMALI VERIFIKASI OTP .AC.ID & PENARIKAN SALDO DOMPET

**Identitas:** `PB-04` | **Pemicu:** `DET-04a` & `DET-04b` (`security/detection/det-04-otp-and-wallet-anomaly.yml`)  
**Pemetaan:** MITRE ATT&CK `T1110` (*Brute Force*), `T1657` (*Financial Theft*) | Risk ID `R-03`, `R-05`, `R-06`, `R-12` | NIST CSF 2.0 `DE.CM`, `RS.MI`, `RC.RP`  
**Acuan:** `docs/arsitektur.md`, `security/ir-plan.md`, `lib/dal/verifikasi.ts`, `lib/dal/dompet.ts`, dan `lib/ledger/index.ts`

---

## 1. Peran & Wewenang
- **Pelaksana Utama:** *Incident Lead* (Iman Dwi Satrio) — memeriksa sub-rule pemicu secara terpisah (`DET-04a` vs `DET-04b`), membekukan sementara permintaan penarikan mencurigakan, atau mengunci verifikasi OTP akun terkait.
- **Eskalasi:** Pemilik Produk (Dosen Pengampu KKS `052353`) — bila terdeteksi manipulasi saldo/buku besar atau penarikan tidak sah yang telah terlanjur diproses.

## 2. Triage & Aturan Severity
- **`S3` (Sedang — `DET-04a`):** Mahasiswa salah menyalin kode OTP `.ac.id` beberapa kali (`> 5 / 5m`) namun tertahan oleh batas `MAX_OTP_ATTEMPTS = 5` (`429 OTP_MAX_ATTEMPTS`).
- **`S2` (Tinggi — `DET-04a` atau `DET-04b`):** Pola tebakan OTP terstruktur pada banyak akun, atau `wallet.withdraw_requested > 3` dalam `5m` dari satu `actorHash`.
- **`S1` (Kritis — `DET-04b`):** Indikasi penarikan saldo dari akun yang baru mengalami pergantian sesi/IP mencurigakan atau inkonsistensi buku besar `WalletTransaction`.

## 3. Analisis (Sumber Log & Query LogQL Terpisah)
- **Sub-rule `DET-04a` (OTP `.ac.id`):**
  ```logql
  sum by (actorHash, reason) (count_over_time({job="studance", service="app"} | json | event="otp.verification_failed" [5m]))
  ```
- **Sub-rule `DET-04b` (Penarikan Dompet):**
  ```logql
  sum by (actorHash) (count_over_time({job="studance", service="app"} | json | event="wallet.withdraw_requested" [5m]))
  ```
Kedua query **dilarang digabung** agar kegagalan OTP dan penarikan dompet tidak saling menjumlah.

## 4. Decision Point (Kriteria × Tindakan Disetujui)

| Kondisi Hasil Analisis | Keputusan & Tindakan Disetujui |
| :--- | :--- |
| **`DET-04a`: Mahasiswa salah ketik OTP (`MAX_OTP_ATTEMPTS`)** | Tetapkan `S3`; arahkan pengguna meminta kode OTP baru setelah 15 menit atau gunakan jalur cadangan KTM. |
| **`DET-04a`: Tebakan OTP masif / berulang lintas akun** | Tetapkan `S2`; cabut sesi akun sumber dan blokir IP sumber sementara. |
| **`DET-04b`: `wallet.withdraw_requested > 3 / 5m` mencurigakan** | Tetapkan `S2`/`S1`; **bekukan sementara (*hold*) hanya proses penarikan (*withdraw*) akun `actorHash` terkait** dan cabut sesinya untuk verifikasi ulang. **DILARANG membekukan seluruh layanan dompet/escrow platform** — saldo *escrow* (`heldBalanceIdr`), proses *ACC*, mediasi sengketa, dan *refund* klien pada pesanan lain yang sah **wajib tetap berjalan normal**. |

## 5. Komunikasi, Pemulihan & Penutupan (*Exit Criteria*)
- **Komunikasi:** Hubungi pemilik akun yang penarikannya ditahan sementara untuk konfirmasi identitas sebelum melepas *hold* penarikan.
- **Exit Criteria:** Konsistensi `activeBalanceIdr`, `heldBalanceIdr`, dan `WalletTransaction` terverifikasi (tidak ada saldo negatif/selisih), sesi mencurigakan dicabut, dan pesanan *escrow* pihak lain tidak terdampak.
