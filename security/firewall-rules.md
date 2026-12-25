# ATURAN FIREWALL & SEGMENTASI JARINGAN (LANGKAH S-1 TUGAS 3 KKS)

**Produk:** Studance — Student-Exclusive Freelance & Micro-Project Marketplace  
**Milestone:** `sec-0.3` — Bagian A (Keamanan Jaringan, TLS 1.2/1.3, & Docker Secrets)  
**Acuan:** `docs/arsitektur.md`, `security/risk-register.md` (`R-01`, `R-02`, `R-07`, `R-08`), `security/hardening-notes.md` (Bab 9), `compose.yaml`, `compose.dev.yaml`, dan `Caddyfile`

---

## 1. Prinsip _Default-Deny_ & Tabel Allow-List Port

Seluruh lalu lintas masuk dari luar host dikelola dengan prinsip _default-deny_ (`ufw default deny incoming`, `ufw default allow outgoing`). Hanya port pada tabel allow-list berikut yang diizinkan terbuka:

|           Port / Protokol            |   Arah   | Layanan                             |    Status Pasca-Segmentasi    | Cakupan Akses & Keterangan                                                                                                                                            | Korelasi Risk ID |
| :----------------------------------: | :------: | :---------------------------------- | :---------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------: |
| **`443/tcp` (dan `443/udp` HTTP/3)** | Inbound  | Caddy 2 (`proxy`)                   |      **ALLOW (Terbuka)**      | Satu-satunya pintu masuk aplikasi (HTTPS/TLS 1.2/1.3 + HSTS `max-age=31536000; includeSubDomains`).                                                                   |  `R-07`, `R-08`  |
|             **`80/tcp`**             | Inbound  | Caddy 2 (`proxy`)                   |     **ALLOW (Redirect)**      | Hanya mengalihkan HTTP ke HTTPS (`308 Permanent Redirect` ke `https://studance.test/`).                                                                               |      `R-07`      |
|             **`22/tcp`**             | Inbound  | OpenSSH (`sshd`)                    |     **ALLOW (Terbatas)**      | Hanya autentikasi kunci publik Ed25519 (`PasswordAuthentication no`, `PermitRootLogin no`, `AllowUsers deploy`). Di lingkungan produksi dibatasi ke IP manajemen/VPN. |      `R-06`      |
|            **`3000/tcp`**            | Inbound  | Next.js (`app`)                     | **DENY (Tertutup dari Host)** | Tanpa `ports:` di `compose.yaml`; hanya dapat dijangkau oleh `proxy` melalui jaringan Docker `frontend`.                                                              |  `R-01`, `R-05`  |
|            **`5432/tcp`**            | Inbound  | PostgreSQL (`db`)                   | **DENY (Tertutup dari Host)** | Tanpa `ports:` di `compose.yaml`; terisolasi penuh pada jaringan `backend` (`internal: true`).                                                                        |  `R-01`, `R-02`  |
|            **`5433/tcp`**            | Dev Only | PostgreSQL Dev (`compose.dev.yaml`) |     **Loopback Dev Only**     | Hanya diaktifkan pada mode pengembangan (`docker compose -f compose.yaml -f compose.dev.yaml up`) dengan ikatan `127.0.0.1:5433:5432`.                                |      `R-01`      |

---

## 2. Arsitektur Segmentasi Jaringan Docker Compose (`compose.yaml`)

```text
[Klien / Peramban]
       │
       │ HTTPS 443/tcp (TLS 1.2/1.3 + HSTS) / HTTP 80/tcp (308 -> HTTPS)
       ▼
┌────────────────────────────┐
│  proxy (caddy:2.9-alpine)  │  ← Satu-satunya service dengan `ports: 80, 443`
│  Log JSON UTC -> stdout    │
└─────────────┬──────────────┘
              │  Network: `frontend` (bridge, internal=false)
              ▼
┌────────────────────────────┐
│  app (Next.js 16, UID 1001)│  ← `read_only`, `cap_drop: ALL`, `no-new-privileges`
│  Secrets: /run/secrets/*   │  ← Tanpa `ports:`
└─────────────┬──────────────┘
              │  Network: `backend` (bridge, internal=true — tanpa rute internet)
              ▼
┌────────────────────────────┐
│  db (postgres:17-alpine)   │  ← `POSTGRES_PASSWORD_FILE=/run/secrets/db_password`
│  Volume: postgres_data     │  ← Tanpa `ports:` & tidak dapat dijangkau `proxy`
└────────────────────────────┘
```

### Bukti Isolasi Jaringan (`security/scan-after.txt`)

- `student-marketplace_frontend`: `internal=false`, subnet `172.19.0.0/16` (menghubungkan `proxy` dan `app`).
- `student-marketplace_backend`: `internal=true`, subnet `172.20.0.0/16` (menghubungkan `app` dan `db` tanpa jalur internet).
- Uji negatif `proxy -> db:5432`: `nc: bad address 'db'` (terisolasi penuh; `proxy` tidak dapat menyelesaikan DNS maupun membuka koneksi ke database).
- Perbandingan **Before vs After** (`security/scan-before.txt` vs `security/scan-after.txt`):
  - **Sebelum (`scan-before.txt`):** port `3000/tcp` dan `5432/tcp` terbuka langsung di `0.0.0.0` & `172.21.250.180`; port `80` & `443` tertutup.
  - **Sesudah (`scan-after.txt`):** port `80/tcp` dan `443/tcp` terbuka melalui `proxy` Caddy; port `3000/tcp` dan `5432/tcp` ditolak (`Connection refused`) baik pada `127.0.0.1` maupun `172.21.250.180`.
  - _Catatan port `5433`:_ Listener `*:5433` yang terlihat pada `ss -tlpn` berasal dari layanan database dev host/eksternal di luar stack `compose.yaml` tersegmentasi.

---

## 3. Aturan `ufw` Target Produksi & Catatan Lingkungan WSL2

Konfigurasi firewall host Linux produksi (`ufw`) yang selaras dengan tabel allow-list di atas:

```bash
# Kebijakan dasar default-deny
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow-list layanan yang diperlukan
sudo ufw allow 80/tcp comment 'Caddy HTTP -> HTTPS redirect'
sudo ufw allow 443/tcp comment 'Caddy HTTPS TLS 1.2/1.3'
sudo ufw allow 443/udp comment 'Caddy HTTP/3 QUIC'
sudo ufw limit 22/tcp comment 'SSH key-only rate-limited'

# Tolak eksplisit akses langsung ke port backend aplikasi & database
sudo ufw deny 3000/tcp comment 'Block direct Next.js access'
sudo ufw deny 5432/tcp comment 'Block direct PostgreSQL access'

# Aktifkan dan periksa status
sudo ufw enable
sudo ufw status verbose
```

> [!NOTE]
> **Batasan Transparan Lingkungan WSL2:** Pada sesi pengujian Ubuntu WSL2 lokal (`IMANDWTYII`), paket `ufw` dan `nmap` belum terpasang dan `sudo` non-interaktif meminta kata sandi. Selain itu, lalu lintas port yang diterbitkan Docker pada Linux dapat melewati rantai `INPUT` `ufw` melalui rantai `DOCKER`/`FORWARD` kecuali disetel `ufw-docker` atau mengikat `ports:` hanya ke antarmuka yang tepat. Oleh karena itu, isolasi `app` (`3000`) dan `db` (`5432`) pada stack `compose.yaml` ditegakkan langsung di lapis arsitektur jaringan Docker Compose (tanpa direktif `ports:` dan `internal: true`), dan dibuktikan lewat `ss -tlpn`, `docker network inspect`, serta uji negatif `nc -zv` pada `security/scan-after.txt`.

---

## 4. Pengelolaan Docker Secrets & Catatan Izin Berkas

- **Pemisahan Compose:** Berkas dev sengaja dinamai **`compose.dev.yaml`** (bukan `compose.override.yaml`) sehingga perintah `docker compose up` selalu berjalan dalam mode tersegmentasi aman secara default.
- **Path Secrets:** `compose.yaml` membaca secrets dari `${STUDANCE_SECRETS_DIR:-./security/secrets}/...` dan memasangnya ke `/run/secrets/*` di kontainer:
  - `db_password` -> `/run/secrets/db_password` (`POSTGRES_PASSWORD_FILE`)
  - `database_url` -> `/run/secrets/database_url` (`DATABASE_URL_FILE`)
  - `better_auth_secret` -> `/run/secrets/better_auth_secret` (`BETTER_AUTH_SECRET_FILE`)
  - `studance_master_key` -> `/run/secrets/studance_master_key` (`STUDANCE_MASTER_KEY_FILE`)
- **Perlindungan Repositori:** Direktori `security/secrets/` terdaftar di `.gitignore` dan `.dockerignore` (diverifikasi dengan `git ls-files security/secrets` kosong).
- **Catatan NTFS/WSL2:** Pada host Linux produksi ext4, simpan berkas secrets di `/etc/studance/secrets/` dengan izin `chmod 600` dan kepemilikan sesuai UID kontainer (`1001:1001` untuk `app`). Pada mount `/mnt/d` (drvfs/NTFS) di WSL2, bit izin POSIX ditampilkan sebagai `0777` sehingga pada demo lokal izin ketat disimulasikan dan didokumentasikan secara jujur.

---

## 5. Korelasi dengan Risk Register (`security/risk-register.md`)

|  Risk ID   | Ancaman Terkait                                                                            | Kontrol pada Langkah S-1                                                                                                                             | Bukti Objektif                                                                            |
| :--------: | :----------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| **`R-01`** | Eksposur langsung port PostgreSQL (`5432`) & aplikasi (`3000`)                             | Hapus `ports:` pada `app` & `db`, isolasi `backend` (`internal: true`), pisah `compose.dev.yaml`.                                                    | `security/scan-before.txt`, `security/scan-after.txt`, `compose.yaml`, `compose.dev.yaml` |
| **`R-02`** | Risiko akses langsung ke aset data/KTM melalui jalur jaringan internal tidak tersegmentasi | Isolasi jaringan `proxy` hanya di `frontend` (`proxy` gagal menjangkau `db:5432`), akses hanya lewat `app` ber-RBAC.                                 | `security/scan-after.txt` (`nc: bad address 'db'`)                                        |
| **`R-04`** | Kebocoran secrets lewat `.env` atau image Docker                                           | Pemasangan secrets melalui `/run/secrets/*`, jembatan `readSecretEnv` (`*_FILE` → `/run/secrets/*` → `process.env`), `.gitignore` & `.dockerignore`. | `lib/env.ts`, `lib/db.ts`, `lib/auth/index.ts`, `tests/security/env-and-origin.test.ts`   |
| **`R-07`** | Intersepsi/downgrade koneksi tanpa enkripsi                                                | Reverse proxy Caddy 2 dengan TLS 1.3 aktif, TLS 1.1 ditolak, HSTS `max-age=31536000; includeSubDomains`, redirect HTTP `308` → HTTPS.                | `Caddyfile`, `security/tls-check.txt`                                                     |
| **`R-08`** | Ketiadaan jejak audit akses terstruktur di perimeter                                       | Log akses JSON UTC terstruktur pada `stdout` Caddy yang merekam metode, URI, status, dan detail negosiasi TLS.                                       | `Caddyfile`, `security/tls-check.txt` (Bagian 5)                                          |
