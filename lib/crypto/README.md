# Modul Kriptografi Platform Studance (`lib/crypto`)

**Mata Kuliah:** Kriptografi (Kode: `052357`) — Semester Ganjil 2026/2027  
**Program Studi:** Ilmu Komputer, Universitas Pertamina  
**Milestone:** `crypto-v0.3` (Tugas 3: Bukti Portofolio `Ed25519` & Manajemen Siklus Hidup Kunci)  
**Dokumen Keputusan:** [KEPUTUSAN.md](../../KEPUTUSAN.md) | **Catatan AI:** [AI_LOG.md](../../AI_LOG.md)

---

## 1. Ringkasan Alur Utama (Bagian A) & Fitur Berbasis Kebutuhan Pengguna (Bagian B)

Direktori `lib/crypto` menyediakan primitif kriptografi aplikasi **Studance** untuk melindungi kerahasiaan (_confidentiality_), integritas (_integrity_), autentisitas (_authenticity_), dan nirsangkal (_non-repudiation_) transaksi mahasiswa dan klien.

### Siapa Penggunanya & Masalah yang Diselesaikan

- **Perekrut / Klien:** Perlu memastikan bahwa sertifikat penyelesaian pesanan (`CompletionProof`) di profil mahasiswa benar-benar diterbitkan oleh platform Studance dan tidak dimodifikasi (nominal, tanggal, atau berkas _deliverables_).
- **Mahasiswa Terverifikasi:** Membutuhkan bukti portofolio yang tetap sah setelah platform melakukan rotasi kunci rutin, namun transparan jika ada insiden kebocoran kunci.
- **Admin Studance:** Membutuhkan mekanisme operasional yang tegas untuk merotasi kunci secara rutin (`ACTIVE` → `DEACTIVATED`) dan mencabut kunci darurat (`REVOKED`) disertai batas waktu dugaan kebocoran (`revokedSince`) tanpa merusak catatan historis yang terbit sebelum insiden.

### Manfaat Sebelum vs Sesudah (`crypto-v0.2` → `crypto-v0.3`)

| Skenario Operasional | Sebelum (`crypto-v0.2` / flag tunggal) | Sesudah (`crypto-v0.3` / `key-lifecycle.ts`) |
| :--- | :--- | :--- |
| **Rotasi kunci rutin** | Berisiko memutus verifikasi bukti lama bila kunci aktif ditimpa atau langsung ditandai `isRevoked`. | Kunci lama berstatus `DEACTIVATED` (`deactivatedAt` tercatat); bukti lama tetap `SAH`, bukti baru otomatis memakai `kid` baru (`ACTIVE`). |
| **Kebocoran kunci privat** | Seluruh bukti lama yang ditandatangani `kid` tersebut ikut tertolak tanpa membedakan waktu terbit. | Admin mencatat `revokedSince` (jam server): bukti dengan `signedAt < revokedSince` tetap `SAH_SEBELUM_CABUT`, sedangkan `signedAt >= revokedSince` (atau tanpa cutoff) ditolak *fail-closed* sebagai `MENCURIGAKAN`. |
| **Pemalsuan tanda tangan / payload** | Pengecekan hanya mengembalikan `valid: false` tanpa klasifikasi status audit yang mudah dibaca perekrut. | Status audit terstruktur (`RUSAK` untuk manipulasi signature/payload/hash, `TIDAK_DIKENAL` untuk `kid` tak terdaftar) ditampilkan di `PortfolioVerifyModal`. |
| **Pengecekan keaslian kunci publik oleh pihak ketiga** | Tidak tersedia endpoint registri publik terstandar untuk mencocokkan sidik jari kunci. | Endpoint publik `GET /api/v1/portofolio/keys` (dibatasi *rate limit* + `Cache-Control: public, max-age=60`) menyajikan `publicKeyPem`, `status`, dan `fingerprintSha256` kanonis tanpa pernah membocorkan kunci privat. |

---

## 2. Peta Struktur Modul `lib/crypto/`

```text
lib/crypto/
├── README.md                    # Dokumentasi teknis Tugas 3 (crypto-v0.3)
├── key-lifecycle.ts             # [T3] Pembangkitan Ed25519 terkelola, fingerprint SHA-256, evaluateProofAuditStatus, ekspor registri publik
├── signature.ts                 # [T3] Penandatanganan & verifikasi Ed25519 (RFC 8032), canonical JSON, SHA-256 deliverables
├── key-manager.ts               # [T2] CSPRNG, load/save master key (0o600, O_EXCL), derivasi subkunci HKDF-SHA256
├── symmetric.ts                 # [T2] AEAD AES-256-GCM (Nonce 96-bit, Tag 128-bit, AAD kontekstual)
├── otp.ts                       # [T2] OTP 6-digit verifikasi .ac.id berbasis CSPRNG + HMAC-SHA256 + TTL 15 menit
├── input-validator.ts           # [T2] Strict allowlist & normalisasi Unicode NFC
├── proposal-vault.ts            # [T2] Adaptor Proposal Vault (integrasi T1 + T2)
├── document-signer.ts           # [T1] Hash digest SHA-256 lampiran proyek
├── token-verifier.ts            # [T1] Verifikasi token lencana HMAC-SHA256
└── tests/                       # Uji regresi Tugas 1–2 (dijalankan via npm run test:crypto)
    ├── crypto-scenario.test.ts
    ├── symmetric.test.ts
    └── key-and-validation.test.ts
```

---

## 3. Tabel Peran Kunci Lengkap (Bagian A + Bagian B)

| Kunci | Jenis | Pembuat | Pemegang | Tujuan | Tempat Simpan | Siklus Hidup |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Ed25519 Privat (`<kid>.pem`)** | Asimetris privat (Ed25519, PKCS#8 PEM) | Admin via `generateManagedEd25519KeyPair` (CSPRNG OS) | Server Studance (signing ACC pesanan) | Menandatangani `CompletionProof` kanonis saat klien klik ACC | `security/keys/<kid>.pem` (mode `0o600`, di-ignore Git) atau env `STUDANCE_ED25519_PRIVATE_KEY_PEM` — **tidak pernah** masuk DB/Git/API | `ACTIVE` (boleh tanda tangan) → `DEACTIVATED` (rotasi rutin) atau `REVOKED` (darurat) |
| **Ed25519 Publik (`publicKeyPem`)** | Asimetris publik (Ed25519, SPKI PEM) | Diturunkan dari pasangan kunci yang sama | Publik (Perekrut, Klien, Mahasiswa, pihak ketiga) | Memverifikasi tanda tangan `CompletionProof` dan menghitung `fingerprintSha256` | Tabel `SigningKeyRecord` (PostgreSQL) & diekspor via `GET /api/v1/portofolio/keys` | Tetap tersimpan untuk audit historis dengan status `ACTIVE`, `DEACTIVATED`, atau `REVOKED` |
| **`STUDANCE_MASTER_KEY`** | Simetris master (256-bit) | CSPRNG OS (`key-manager.ts`) | Server Studance (`DS4`) | Induk derivasi HKDF-SHA256 (*Satu Kunci, Satu Tujuan*) | Env `STUDANCE_MASTER_KEY` atau `~/.studance/master.key` (`0o600`) | Statis pada `v0.3` (rotasi KEK/DEK terjadwal di roadmap `v1.0`) |
| **Subkunci `proposal-encryption` & `ktm-encryption`** | Simetris turunan HKDF-SHA256 (32B) | `deriveSubkey()` dari `STUDANCE_MASTER_KEY` | Server Studance (in-memory) | AEAD `AES-256-GCM` untuk *Sealed Proposal Vault* & foto KTM (`DS3`) | Tidak disimpan; diturunkan saat runtime | Mengikuti siklus `STUDANCE_MASTER_KEY` |
| **Subkunci `otp-verification` & `audit-log-chain`** | Simetris turunan HKDF-SHA256 (32B) | `deriveSubkey()` dari `STUDANCE_MASTER_KEY` | Server Studance (in-memory) | `HMAC-SHA256` untuk digest OTP `.ac.id` (TTL 15 mnt) & rantai hash log audit `DS2` | Tidak disimpan; diturunkan saat runtime | Mengikuti siklus `STUDANCE_MASTER_KEY` |

### Cara Memastikan Keaslian Kunci Publik

1. Klien/perekrut memanggil endpoint publik `GET /api/v1/portofolio/keys` (tanpa sesi; `Cache-Control: public, max-age=60`).
2. Setiap entri memuat `kid`, `algorithm: "Ed25519"`, `status`, `fingerprintSha256`, `publicKeyPem`, `createdAt`, `deactivatedAt`, `revokedSince`, dan `revokedAt`.
3. `fingerprintSha256` dihitung secara kanonis dari format biner **SPKI DER** (`computePublicKeyFingerprint`), sehingga tahan terhadap perbedaan spasi atau *line ending* (LF vs CRLF).
4. Perekrut dapat membandingkan `fingerprintSha256` yang tampil pada `PortfolioVerifyModal` di `/profil` dengan entri `kid` pada `/api/v1/portofolio/keys` untuk memastikan kunci publik yang dipakai benar-benar milik platform Studance.

---

## 4. Alur Data & 5 Status Audit (`evaluateProofAuditStatus`)

Saat `POST /api/v1/portofolio/verifikasi` dijalankan (`lib/dal/portofolio.ts`), server melakukan:
1. Verifikasi kriptografis tanda tangan `Ed25519`, kanonisasi JSON (`canonicalPayload`), dan pencocokan `deliverableSha256` (bila disertakan).
2. Evaluasi status siklus hidup kunci melalui fungsi murni `evaluateProofAuditStatus(...)` menggunakan **jam server (`proof.signedAt`)** dibandingkan dengan **`signingKey.revokedSince`** — bukan jam perangkat klien, agar waktu penerbitan tidak bisa dipalsukan oleh *browser* atau *request* pihak luar.

| `auditStatus` | `valid` | Kondisi Evaluasi | Arti bagi Perekrut / Klien |
| :--- | :---: | :--- | :--- |
| **`SAH`** | `true` | Signature cocok & kunci berstatus `ACTIVE` atau `DEACTIVATED` | Bukti valid dan autentik (tetap sah pasca rotasi rutin). |
| **`SAH_SEBELUM_CABUT`** | `true` | Signature cocok, kunci `REVOKED`, `revokedSince` ada, dan `signedAt < revokedSince` | Bukti terbit sebelum waktu dugaan kebocoran kunci. |
| **`MENCURIGAKAN`** | `false` | Kunci `REVOKED` dan (`revokedSince` kosong atau `signedAt >= revokedSince`) | Terbit pada/setelah jendela kebocoran kunci (*fail-closed*). |
| **`RUSAK`** | `false` | Signature, payload kanonis, atau hash SHA-256 tidak cocok | Bukti atau berkas *deliverables* telah dimodifikasi/dipalsukan. |
| **`TIDAK_DIKENAL`** | `false` | Record `keyId` tidak ditemukan atau status kunci tidak dikenali | Penerbit tidak terdaftar (*fail-closed*). |

---

## 5. Cara Menjalankan & Menguji dari Tag `crypto-v0.3`

> Di Windows PowerShell dengan nvm, aktifkan Node.js `v24.24.0` sementara untuk sesi terminal:
> ```powershell
> $env:PATH = "$env:NVM_HOME\v24.24.0;$env:PATH"
> node -v
> ```

```bash
# 1. Uji Bagian A (Alur utama Ed25519: checkout -> deliverables -> ACC -> verifikasi)
npx vitest run tests/integration/pesanan-ed25519.test.ts

# 2. Uji Bagian B (Vektor RFC 8032, unit key-lifecycle, rotasi/revokasi & registri publik)
npx vitest run tests/crypto/key-lifecycle.test.ts tests/integration/key-lifecycle-admin.test.ts

# 3. Uji Regresi Tugas 1–2 (lib/crypto/tests/)
npm run test:crypto

# 4. Seluruh suite Vitest (9 file, 52 tes)
npx vitest run
```

---

## 6. Tabel Skenario Uji (Bagian A, Bagian B, & Regresi T1–T2)

### A. Unit & Vektor Standar (`tests/crypto/key-lifecycle.test.ts` — `4/4` lulus)

| Skenario | Kategori | Hasil yang Diverifikasi | Status |
| :--- | :--- | :--- | :---: |
| `RFC8032-TEST1` | Vektor Standar | Tanda tangan Ed25519 deterministik persis cocok dengan RFC 8032 §7.1 TEST 1 | Lulus |
| Pembangkitan & Fingerprint | Positif | File privat terbuat di `os.tmpdir()`, fingerprint SHA-256 (64 hex) tahan CRLF vs LF, pemuatan ulang berhasil | Lulus |
| Path Traversal pada `kid` | Negatif | `../evil` dan `..\evil` ditolak saat generate maupun load | Lulus |
| Matriks `evaluateProofAuditStatus` | Positif/Negatif | Seluruh 5 status (`SAH`, `SAH_SEBELUM_CABUT`, `MENCURIGAKAN`, `RUSAK`, `TIDAK_DIKENAL`) akurat & *fail-closed* | Lulus |

### B. Integrasi Bagian A (`tests/integration/pesanan-ed25519.test.ts` — `5/5` lulus)

| Kode | Kategori | Skenario yang Diuji | Status |
| :--- | :--- | :--- | :---: |
| `ORD-POS-01` | Positif | Checkout → unggah *deliverables* (SHA-256) → tolak non-klien (`403`) → ACC klien → bukti Ed25519 valid | Lulus |
| `ED25519-NEG-01` | Negatif | Verifikasi gagal (`DELIVERABLE_HASH_MISMATCH`) bila `deliverableSha256` diubah | Lulus |
| `ED25519-NEG-02` | Negatif | Verifikasi gagal bila byte `signature` dirusak | Lulus |
| `ED25519-NEG-03` | Negatif | Verifikasi *fail-closed* (`valid: false`, `reason: 'KEY_REVOKED'`) bila `isRevoked = true` tanpa `revokedSince` | Lulus |
| `ED25519-NEG-04` | Negatif | Verifikasi gagal (`auditStatus: 'RUSAK'`) bila `canonicalPayload` diubah (tampering nominal) | Lulus |

### C. Integrasi Bagian B (`tests/integration/key-lifecycle-admin.test.ts` — `6/6` lulus)

| Kode | Kategori | Skenario yang Diuji | Status |
| :--- | :--- | :--- | :---: |
| `B-POS-01` | Positif | Rotasi kunci: `initialKid` → `DEACTIVATED` (bukti lama tetap `SAH`), bukti baru memakai `rotatedKid` (`ACTIVE`) | Lulus |
| `B-POS-02` | Positif | Pencabutan berbasis `revokedSince`: `t1 < revokedSince` → `SAH_SEBELUM_CABUT`, `t2 >= revokedSince` → `MENCURIGAKAN` | Lulus |
| `B-POS-03` | Positif | `GET /api/v1/portofolio/keys` publik (`200`, `Cache-Control: max-age=60`), fingerprint cocok, tanpa `PRIVATE KEY` | Lulus |
| `B-NEG-01` | Negatif | Pengguna `USER` biasa ditolak `403` saat memanggil `rotateSigningKey` / `revokeSigningKey` | Lulus |
| `B-NEG-02` | Negatif | Cabut `kid` tak dikenal ditolak `404`; duplikasi pencabutan `REVOKED` ditolak `409` | Lulus |
| `B-NEG-03` | Negatif | Tanda tangan palsu dari pasangan kunci Ed25519 berbeda ditolak *fail-closed* (`auditStatus: 'RUSAK'`) | Lulus |

### D. Regresi Tugas 1–2 (`npm run test:crypto`)

- `lib/crypto/tests/crypto-scenario.test.ts` (`4/4` lulus)
- `lib/crypto/tests/symmetric.test.ts` (`5/5` lulus)
- `lib/crypto/tests/key-and-validation.test.ts` (`5/5` lulus)

Keputusan arsitektur lengkap beserta perbandingan alternatif tersedia di [KEPUTUSAN.md](../../KEPUTUSAN.md) (khususnya `ADR-04` dan `ADR-07`).

---

## 7. Keterbatasan Jujur & Rencana Pengembangan (Menuju `v1.0`)

1. **Penyimpanan Kunci Privat Masih Berbasis File/Env Lokal:** Kunci privat `Ed25519` disimpan di `security/keys/<kid>.pem` (`0o600`) atau variabel lingkungan, belum menggunakan **HSM/KMS cloud** (mis. AWS KMS, GCP Cloud KMS, atau HashiCorp Vault) dengan isolasi perangkat keras.
2. **Autentikasi Kunci Publik Belum Menggunakan CA Eksternal:** Keaslian kunci publik diverifikasi melalui registri platform `GET /api/v1/portofolio/keys` dan pencocokan `fingerprintSha256`, belum memakai rantai sertifikat **CA X.509 eksternal / multi-institusi**.
3. **Rotasi KEK/DEK (*Envelope Encryption*) untuk `DS3` Belum Diotomasi:** Proposal terenkripsi dan foto KTM (`AES-256-GCM`) masih bergantung pada `STUDANCE_MASTER_KEY` tunggal; otomatisasi rotasi *envelope encryption* dijadwalkan pada tahap menuju `v1.0`.
