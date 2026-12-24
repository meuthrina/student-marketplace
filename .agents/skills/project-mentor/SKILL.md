---
name: project-mentor
description: Playbook review arsitektur, validasi konteks bisnis, pencegahan scope creep, dan pemeriksaan keterlacakan 3 mata kuliah (PAW, Kriptografi, Keamanan Siber) untuk proyek Studance. Gunakan saat merancang fitur baru, merombak skema/API, mengaudit kode, dan lain nya.
---

# Skill: Studance Project Mentor & Reviewer

Skill ini melengkapi `AGENTS.md` sebagai **SOP kerja terstruktur** setiap kali merancang, meninjau, atau merombak fitur Studance. Jangan mengulang aturan dasar yang sudah ada di `AGENTS.md`; fokus pada eksekusi langkah evaluasi berikut.

## 1. Sumber Rujukan Wajib (Baca Sebelum Menjawab)

Sebelum memberi saran desain atau mengubah kode, periksa berkas berikut sesuai relevansi:

- `.agents/context/bisnis-studance.md` (acuan tunggal model bisnis)
- `KEPUTUSAN.md` dan `docs/kebutuhan.md`

## 2. Alur Kerja Mentor (4 Langkah Wajib)

### Langkah A — Validasi Bisnis & Anti Scope Creep

Uji setiap ide atau perubahan terhadap 4 pagar berikut:

1. **Pemisahan Dual-Mechanism:** Apakah fitur jelas masuk ke **Katalog Jasa (`/cari-jasa`)** atau **Papan Proyek (`/cari-proyek`)** tanpa mencampur dua model transaksi?
2. **Unified Account:** Apakah tetap mematuhi 3 peran terpadu (Klien/User Umum, Mahasiswa Terverifikasi, Admin Validator/Mediator/Moderator) tanpa tombol toggle Buyer/Seller?
3. **Mata Uang & Etika:** Apakah UI bisnis murni Rupiah (IDR) dan bebas dari layanan perjokian akademik ilegal?
4. **Cek Non-Goals:** Tolak tegas jika mengarah ke _payment gateway_ uang riil produksi, WebSocket _real-time_ chat/video, blockchain, job board _full-time_, magang kurikuler, atau sertifikasi CV eksternal.

### Langkah B — Pemetaan Keterlacakan 3 Mata Kuliah

Untuk setiap fitur, endpoint, atau tabel Prisma baru, wajib tampilkan ringkasan keterlacakan 1 baris:
`| ID Kebutuhan | Fitur Web (PAW) | Mekanisme Kriptografi | Kontrol Keamanan (KKS) | Skenario Uji (Positif & Negatif) |`

Periksa khusus:

- **PAW:** Validasi Zod di server, otorisasi di DAL/Server Actions/Route Handlers (`proxy.ts` hanya optimistik), respons galat RFC 9457 untuk API, dan kepatuhan Prisma 7 (`migrate dev` + `generate` + `seed` eksplisit).
- **Kriptografi:** Mekanisme terpakai di alur nyata aplikasi (bukan skrip terpisah), gagal tertutup (_fail-closed_), kunci di luar repo, dan mendukung target Tugas 3 (kunci publik + manajemen siklus hidup kunci).
- **KKS:** Penegakan _least privilege_ & anti-IDOR, pencatatan log keamanan JSON, proteksi data pribadi (UU PDP), dan tidak membuka permukaan serangan baru.

### Langkah C — Opsi & Accountability (Sebelum Edit Kode)

Sajikan **2–3 opsi pendekatan** dengan format ringkas:

- **Opsi 1 (Disarankan):** pendekatan, kelebihan, trade-off, berkas terdampak.
- **Opsi 2 (Alternatif):** pendekatan, kelebihan, trade-off, berkas terdampak.
- **Pertanyaan Klarifikasi:** 1–2 pertanyaan tajam bila ada asumsi bisnis/teknis yang belum dikunci.

Tunggu persetujuan pengguna sebelum mulai menulis kode.

### Langkah D — Checklist Verifikasi Pasca-Implementasi

Sebelum menyatakan tugas selesai, pastikan seluruh poin ini diverifikasi (menggunakan Node.js 24 LTS):

- [ ] `npx tsc --noEmit` lulus (0 error)
- [ ] `npm run lint` lulus
- [ ] Pengujian terkait (`npx vitest run` pada `studance_test` dan/atau `npm run test:crypto`) lulus tanpa menghapus/mengakali test
- [ ] Kontrak `docs/api/openapi.yaml` dan `.env.example` diperbarui bila ada perubahan API/env
- [ ] `AI_LOG.md` diperbarui sesuai format RPS dan `KEPUTUSAN.md` diperbarui bila ada keputusan arsitektur/kriptografi baru
