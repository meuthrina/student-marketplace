# PLAYBOOK PB-02: PELANGGARAN OTORISASI ADMIN, CSRF & KOMPROMI KUNCI ED25519

**Identitas:** `PB-02` | **Pemicu:** `DET-02` (`security/detection/det-02-admin-authz-csrf.yml`)  
**Pemetaan:** MITRE ATT&CK `T1078` (*Valid Accounts*), `T1190` (*Exploit Public-Facing Application*) | Risk ID `R-02`, `R-04`, `R-05` | NIST CSF 2.0 `DE.CM`, `RS.MI`, `RC.RP`  
**Acuan:** `docs/arsitektur.md`, `security/ir-plan.md`, `lib/crypto/README.md`, `lib/dal/admin.ts`, dan `lib/api/origin.ts`

---

## 1. Peran & Wewenang
- **Pelaksana Utama:** *Incident Lead* (Iman Dwi Satrio) — mengisolasi sesi admin/pengguna, memblokir IP penyerang, dan mengeksekusi pencabutan kunci `Ed25519`.
- **Eskalasi:** Pemilik Produk (Dosen Pengampu KKS `052353`) — persetujuan penonaktifan sementara `/admin` atau rotasi `BETTER_AUTH_SECRET` menyeluruh.

## 2. Triage & Aturan Severity
- **`S2` (Tinggi):** Penolakan berulang `csrf.rejected` atau `authz.denied` pada `/admin*` (`> 3` dalam `10m`) oleh akun non-admin atau eksternal tanpa tanda-tanda akses berhasil.
- **`S1` (Kritis):** Akun `ADMIN` terindikasi diambil alih, atau ditemukan indikasi kebocoran kunci privat `Ed25519` (`security/keys/<kid>.pem` / env) sehingga bukti `CompletionProof` palsu berpotensi diterbitkan.

## 3. Analisis (Sumber Log & Query LogQL)
```logql
sum by (ip, event, route) (count_over_time({job="studance", service="app"} | json | event="csrf.rejected" or (event="authz.denied" and route=~"^(/admin|/api/v1/admin).*") [10m]))
```
Periksa pula jejak audit di `security/logs/audit.jsonl` (`verifyAuditLogChain()`) untuk memastikan tidak ada perubahan status verifikasi KTM, resolusi sengketa, atau rotasi/cabut kunci yang tidak sah.

## 4. Decision Point (Kriteria × Tindakan Disetujui)

| Kondisi Hasil Analisis | Keputusan & Tindakan Disetujui |
| :--- | :--- |
| **Hanya `csrf.rejected` / `authz.denied` ditolak `403`** | Tetapkan `S2`; blokir IP sumber sementara, periksa asal `actorHash` jika terautentikasi, dan verifikasi tidak ada permintaan yang lolos `200`. |
| **Kompromi akun `ADMIN` (ada aksi tidak sah)** | Tetapkan **`S1`**; hapus seluruh baris `sessions` milik akun `ADMIN` terkait, rotasi `BETTER_AUTH_SECRET`, audit seluruh keputusan KTM/sengketa sejak waktu kompromi, dan eskalasi ≤ 1 jam. |
| **Dugaan kebocoran kunci privat `Ed25519`** | Tetapkan **`S1`**; segera cabut kunci menggunakan **`revokeSigningKey`** pada tab **Manajemen Kunci Ed25519** di `/admin` dengan mengisi **`revokedSince`** (timestamp UTC dugaan awal kebocoran) dan alasan pencabutan, lalu bangkitkan `kid` baru (`ACTIVE`) via `rotateSigningKey`. |

### Dampak Teknis Pencabutan Kunci (`revokeSigningKey`)
- Bukti `CompletionProof` yang ditandatangani sebelum `revokedSince` (`signedAt < revokedSince`) tetap berstatus **`SAH_SEBELUM_CABUT`**.
- Bukti yang terbit pada atau setelah `revokedSince` (`signedAt >= revokedSince`) otomatis ditolak *fail-closed* sebagai **`MENCURIGAKAN`** pada `GET /api/v1/portofolio/keys` dan `PortfolioVerifyModal`.

## 5. Komunikasi, Pemulihan & Penutupan (*Exit Criteria*)
- **Komunikasi:** Laporkan ke Pemilik Produk dalam ≤ 1 jam untuk `S1`. Jika kunci `Ed25519` dicabut, pastikan halaman `/profil` dan endpoint publik `/api/v1/portofolio/keys` menampilkan status `REVOKED` yang akurat.
- **Exit Criteria:** Sesi mencurigakan dicabut, kunci baru `ACTIVE` terpasang dengan izin `0o600`, integritas `audit.jsonl` terverifikasi, dan tidak ada aktivitas lanjutan.
