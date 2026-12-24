# Spesifikasi Arsitektur & Data Flow Diagram (DFD) — Studance

**Mata Kuliah Terintegrasi:** Keamanan Komputasi dan Siber (`052353`) | Kriptografi (`052357`) | Pengembangan Aplikasi Web (`052355`)  
**Program Studi:** Ilmu Komputer, Universitas Pertamina  
**Penyusun:** Iman Dwi Satrio (NIM: 105224029)  
**Acuan Kebutuhan & Aset:** `docs/kebutuhan.md` (`K-01` s.d. `K-12`) dan `security/asset-inventory.md` (`A-01` s.d. `A-14`)

---

## 1. Pendahuluan & Metodologi

Dokumen ini memetakan seluruh komponen aktif, penyimpanan data, aliran data berlabel, mekanisme perlindungan kriptografi, dan batas kepercayaan (_Trust Boundaries_) pada platform **Studance**. Perancangan mengacu pada metodologi **Adam Shostack (_Threat Modeling: Designing for Security_)** dan **NIST SP 800-30 Rev. 1**.

### 1.1 Integrasi 3 Mata Kuliah

1. **Pengembangan Aplikasi Web (`052355`):** Arsitektur _Client-Server_ berbasis Next.js 16 App Router, Server Actions, Route Handlers, Better Auth 1.x, serta persistensi PostgreSQL 18 melalui Prisma ORM 7.
2. **Kriptografi (`052357`):** Menandai secara eksplisit data yang dilindungi mekanisme kriptografi pada aliran dan penyimpanan (TLS 1.3 in-transit, Argon2id/scrypt untuk kata sandi, CSPRNG + HMAC-SHA256 untuk OTP `.ac.id`, HKDF + AES-256-GCM untuk _Sealed Proposal Vault_, SHA-256 + Ed25519 untuk bukti penyelesaian & portofolio).
3. **Keamanan Komputasi dan Siber (`052353`):** Menjadi dasar identifikasi serangan STRIDE pada setiap elemen yang melintasi _Trust Boundary_, penegakan _least privilege_, serta pencatatan log audit _append-only_.

---

## 2. Legenda Notasi DFD Standar

| Notasi Mermaid                     | Bentuk Visual Baku         | Tipe Elemen           | Deskripsi                                                                        |
| :--------------------------------- | :------------------------- | :-------------------- | :------------------------------------------------------------------------------- |
| `E1["..."]`                        | **Persegi Panjang**        | External Entity (`E`) | Aktor manusia atau layanan eksternal di luar kendali sistem.                     |
| `P1(("..."))`                      | **Lingkaran**              | Process (`P`)         | Modul eksekusi _runtime_ yang memproses, memvalidasi, atau mentransformasi data. |
| `DS1[("...")]`                     | **Silinder**               | Data Store (`DS`)     | Media penyimpanan data persisten (basis data, berkas, log, kunci, backup).       |
| `--> \|"Fxx: ..."\|`               | **Panah Berarah Berlabel** | Data Flow (`F`)       | Objek data spesifik (_payload_) yang berpindah antar-elemen.                     |
| `subgraph TBx` (garis putus-putus) | **Kotak Putus-Putus**      | Trust Boundary (`TB`) | Batas perubahan tingkat kepercayaan atau lingkungan jaringan/eksekusi.           |

---

## 3. Diagram DFD Level 0 & Trust Boundaries

```mermaid
flowchart TB
    %% Styling Notasi Baku DFD
    classDef entity fill:#fce7f3,stroke:#db2777,stroke-width:2px,color:#111827
    classDef process fill:#e0e7ff,stroke:#4f46e5,stroke-width:2px,color:#111827
    classDef datastore fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#111827
    classDef boundary fill:#f8fafc,stroke:#334155,stroke-width:2px,stroke-dasharray:6 6,color:#0f172a

    subgraph TB1["TB1: Public / Untrusted Network Zone (Internet & Browser)"]
        direction LR
        E1["E1: Klien / User Umum<br/>(Browser — Guest, UMKM, Sivitas)"]:::entity
        E2["E2: Mahasiswa Terverifikasi<br/>(Browser — Penyedia Jasa & Klien)"]:::entity
        E3["E3: Administrator Platform<br/>(Browser — Validator, Mediator, Moderator)"]:::entity
        E4["E4: Layanan Email / SMTP Kampus<br/>(Pengiriman OTP .ac.id)"]:::entity
    end

    subgraph TB2["TB2: Application Server Zone (Docker Host — Non-Root)"]
        direction TB
        P1(("P1: Web App & API<br/>(Next.js, Katalog, Proyek,<br/>/chat, /pesanan)")):::process
        P2(("P2: Auth, RBAC &<br/>Verifikasi Kampus<br/>(Better Auth, OTP, KTM)")):::process
        P3(("P3: Modul Kriptografi<br/>(AES-256-GCM Vault,<br/>HKDF, Ed25519 Signer)")):::process
        P4(("P4: Ledger Proteksi Dana<br/>& Modul Admin<br/>(/dompet, /admin)")):::process
    end

    subgraph TB3["TB3: Internal Data & Restricted Storage Zone (Isolated Network)"]
        direction LR
        DS1[("DS1: PostgreSQL 18<br/>(Akun, Jasa, Proyek, Chat,<br/>Pesanan, Wallet, Bukti)")]:::datastore
        DS2[("DS2: Audit Log JSON<br/>(Append-Only Security Logs)")]:::datastore
        DS3[("DS3: File Storage<br/>(Foto KTM, Lampiran /chat,<br/>Deliverables)")]:::datastore
        DS4[("DS4: Key & Secrets Store<br/>(~/.studance/master.key, .env,<br/>Ed25519 Private Key)")]:::datastore
        DS5[("DS5: Backup Archive<br/>(Arsip 3-2-1 Terenkripsi)")]:::datastore
    end

    %% Aliran Data TB1 <-> TB2
    E1 -->|"F01: [TLS 1.3] Kredensial Login/Daftar,<br/>Filter Katalog, Request Scope, Chat,<br/>Post Proyek & Checkout"| P1
    P1 -->|"F02: [TLS 1.3] Katalog IDR, Status Proyek,<br/>Utas Chat, Bukti ACC & Mutasi Saldo"| E1

    E2 -->|"F03: [TLS 1.3] Kredensial, Email .ac.id /<br/>OTP / Foto KTM, Listing Jasa, Status<br/>Aktif/Sibuk, Proposal, Deliverables, Withdraw"| P1
    P1 -->|"F04: [TLS 1.3] Pesanan Masuk, Chat,<br/>Papan Proyek, Saldo Aktif &<br/>Portofolio Bertanda Tangan Ed25519"| E2

    E3 -->|"F05: [TLS 1.3] Kredensial Admin,<br/>Keputusan Validasi KTM, Mediasi Sengketa<br/>(Cair/Refund), & Takedown Listing"| P4
    P4 -->|"F06: [TLS 1.3] Antrean KTM, Tiket Sengketa,<br/>Riwayat Chat/Scope & Log Audit"| E3

    P2 -->|"F07: [TLS 1.3] Permintaan Kirim OTP<br/>6-Digit ke Email .ac.id"| E4
    E4 -.->|"F08: Status Pengiriman Email / Bounce"| P2

    %% Aliran Internal Antar-Proses di TB2
    P1 <-->|"F09: Kredensial, Token Sesi HttpOnly,<br/>OTP & Status RBAC/Verifikasi"| P2
    P1 <-->|"F10: Payload Proposal (Plaintext/Ciphertext),<br/>Data ACC, Hash Deliverables &<br/>Verifikasi Tanda Tangan Ed25519"| P3
    P1 <-->|"F11: Mutasi Checkout, ACC, Refund,<br/>Withdraw & Tiket Sengketa"| P4
    P4 -->|"F12: Verifikasi Hak Akses ADMIN"| P2

    %% Aliran TB2 <-> TB3
    P1 <-->|"F13: Query Prisma Terparameterisasi<br/>(Katalog, Proyek, Chat, Pesanan)"| DS1
    P2 <-->|"F14: [Argon2id/scrypt Hash] Password,<br/>[HMAC-SHA256] Hash OTP & Status Akun"| DS1
    P3 <-->|"F15: [AES-256-GCM + AAD] Sealed Proposal,<br/>[SHA-256] Digest & [Ed25519] Signature"| DS1
    P4 <-->|"F16: Transaksi Atomik Ledger<br/>(Wallet, WalletTransaction, Tiket)"| DS1

    P2 -->|"F17: Append Log Autentikasi & OTP"| DS2
    P3 -->|"F18: Append Log Verifikasi Kripto"| DS2
    P4 -->|"F19: Append Log Keputusan Admin & Ledger"| DS2

    P1 <-->|"F20: Baca/Tulis Lampiran /chat<br/>& File Deliverables"| DS3
    P2 <-->|"F21: Simpan/Baca Foto KTM<br/>(Validasi Magic Bytes)"| DS3

    DS4 -->|"F22: Muat BETTER_AUTH_SECRET<br/>& Pepper OTP (Read-Only)"| P2
    DS4 -->|"F23: Muat Master Key (HKDF)<br/>& Ed25519 Private Key (Read-Only)"| P3

    DS1 -.->|"F24: Dump Periodik Terjadwal<br/>(Backup 3-2-1)"| DS5
    DS3 -.->|"F25: Salinan Berkas Terjadwal"| DS5

    style TB1 fill:#f8fafc,stroke:#64748b,stroke-width:2px,stroke-dasharray:6 6
    style TB2 fill:#eff6ff,stroke:#2563eb,stroke-width:2px,stroke-dasharray:6 6
    style TB3 fill:#f0fdf4,stroke:#15803d,stroke-width:2px,stroke-dasharray:6 6
```

---

## 4. Rincian Elemen & Batas Kepercayaan

### 4.1 Batas Kepercayaan (_Trust Boundaries_)

- **TB1 — Public / Untrusted Network Zone:** Area di luar kendali server tempat browser pengguna (`E1`, `E2`, `E3`) dan layanan email eksternal (`E4`) berinteraksi melalui jaringan publik. Seluruh payload masuk dianggap tidak tepercaya (_untrusted_).
- **TB2 — Application Server Zone (Docker Host Non-Root):** Lingkungan eksekusi aplikasi Next.js dan modul backend di dalam kontainer terisolasi (_non-root_). Menjadi tempat penegakan autentikasi, otorisasi RBAC/kepemilikan objek, validasi Zod 4, serta operasi kriptografi sebelum menyentuh data store.
- **TB3 — Internal Data & Restricted Storage Zone:** Zona keamanan tertinggi yang mengisolasi basis data, log audit, file sensitif, kunci kriptografi, dan backup dari akses internet langsung.

### 4.2 Katalog External Entities (`E`)

| ID   | Nama Entitas                      | Kaitan Kebutuhan                               | Peran & Data Utama                                                                                                                                                                                    |
| :--- | :-------------------------------- | :--------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `E1` | Klien / User Umum (Browser)       | `K-01`, `K-02`, `K-04`, `K-06`, `K-09`, `K-10` | Menjelajahi katalog, mengirim _Request Scope_, berdiskusi di `/chat`, memposting proyek, melakukan checkout Proteksi Dana, dan klik _ACC/Approve_.                                                    |
| `E2` | Mahasiswa Terverifikasi (Browser) | `K-03`, `K-05`, `K-06`, `K-08`, `K-10`, `K-11` | Mengajukan verifikasi `.ac.id`/KTM, mengelola etalase & status `Aktif`/`Sibuk`, mengirim proposal proyek, mengunggah _deliverables_, dan melakukan _withdraw_. (Tetap dapat bertindak sebagai Klien). |
| `E3` | Administrator Platform (Browser)  | `K-08`, `K-12`                                 | Mengakses `/admin` untuk validasi foto KTM (Validator), memutus sengketa cair/refund (Mediator), dan menindak listing melanggar etika akademik (Moderator).                                           |
| `E4` | Layanan Email / SMTP Kampus       | `K-08`                                         | Mengirimkan kode OTP 6-digit verifikasi ke email institusi `.ac.id`.                                                                                                                                  |

### 4.3 Katalog Processes (`P`)

| ID   | Nama Proses                        | Tanggung Jawab Utama                                                                                                                                                                 |
| :--- | :--------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `P1` | Aplikasi Web Next.js & API         | Menangani App Router, UI katalog jasa & papan proyek, inbox `/chat`, ruang kerja `/pesanan`, validasi Zod 4, dan forwarding permintaan ke `P2`–`P4`.                                 |
| `P2` | Auth, RBAC & Verifikasi Kampus     | Mengelola Better Auth 1.x (`HttpOnly` session cookie), pemeriksaan peran & kepemilikan objek (DAL), OTP `.ac.id` (HMAC-SHA256, 15 menit), dan validasi unggahan KTM (_magic bytes_). |
| `P3` | Modul Kriptografi                  | Mengelola enkripsi/dekripsi _Sealed Proposal Vault_ (HKDF + AES-256-GCM + AAD), hashing dokumen SHA-256, serta penandatanganan & verifikasi bukti penyelesaian/portofolio (Ed25519). |
| `P4` | Ledger Proteksi Dana & Modul Admin | Menjalankan transaksi atomik buku besar `/dompet`, menangani alur checkout/ACC/refund/withdraw, serta memproses keputusan Admin di `/admin`.                                         |

### 4.4 Katalog Data Stores (`DS`) di Zona `TB3`

| ID    | Nama Data Store                | Aset Terkait                  | Mekanisme Perlindungan Utama                                                                                                                         |
| :---- | :----------------------------- | :---------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DS1` | PostgreSQL 18                  | `A-01`, `A-03`–`A-07`, `A-09` | Isolasi jaringan internal, kueri terparameterisasi Prisma ORM, kata sandi ter-hash, proposal terenkripsi AES-256-GCM, bukti bertanda tangan Ed25519. |
| `DS2` | Audit Log JSON (_Append-Only_) | `A-13`                        | Log terstruktur tanpa plaintext kata sandi/secrets untuk pelacakan autentikasi, verifikasi kripto, dan keputusan Admin/ledger.                       |
| `DS3` | File Storage                   | `A-02`, `A-05`, `A-07`        | Direktori terisolasi di luar `public/`, validasi ekstensi & _magic bytes_ sebelum simpan, kontrol akses baca per pemilik/Admin.                      |
| `DS4` | Key & Secrets Store            | `A-10`, `A-11`                | Disimpan di luar repositori.                                                                                                                         |
| `DS5` | Backup Archive (3-2-1)         | `A-14`                        | Salinan cadangan berkala `DS1` dan `DS3` untuk pemulihan insiden sesuai target RTO/RPO.                                                              |

---

## 5. Ringkasan Data yang Dilindungi Mekanisme Kriptografi

| Data / Aliran                               | Lokasi DFD                  | Mekanisme Kriptografi                                                    | Tujuan Keamanan                                           |
| :------------------------------------------ | :-------------------------- | :----------------------------------------------------------------------- | :-------------------------------------------------------- |
| Seluruh lalu lintas browser ↔ server & SMTP | `F01`–`F08`                 | TLS 1.3                                                                  | Kerahasiaan & integritas _in-transit_                     |
| Kata sandi pengguna                         | `F14` (`P2` → `DS1`)        | Argon2id / scrypt + garam unik (Better Auth)                             | Kerahasiaan _at-rest_ & ketahanan _brute-force_           |
| Token OTP verifikasi `.ac.id`               | `F07`, `F14`, `F22`         | CSPRNG + HMAC-SHA256 (batas 15 menit)                                    | Autentisitas & integritas token                           |
| Proposal proyek mahasiswa                   | `F10`, `F15` (`P3` ↔ `DS1`) | HKDF-SHA256 + AES-256-GCM (nonce 96-bit unik, AAD `proyekId\|studentId`) | Kerahasiaan, integritas & anti _context-swapping_         |
| Hash lampiran & _deliverables_              | `F10`, `F15`                | SHA-256                                                                  | Deteksi modifikasi berkas                                 |
| Bukti penyelesaian pesanan & portofolio     | `F04`, `F10`, `F15`         | Tanda tangan digital Ed25519 + manajemen siklus kunci                    | Integritas, autentisitas & nirsangkal (_non-repudiation_) |
