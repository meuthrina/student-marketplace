# Dokumen Teknis Modul 8 — RESTful API dengan Route Handlers

**Nama/NIM** : Iman Dwi Satrio / 105224029  
**Repositori** : https://github.com/meuthrina/student-marketplace  
**Mata Kuliah**: Praktikum Pengembangan Aplikasi Web (052356) — Pekan 8

---

## 1. Daftar Endpoint

Seluruh operasi RESTful API versi `v1` ditempatkan di bawah prefiks `/api/v1`. Pemetaan kebutuhan fungsional mengacu pada berkas spesifikasi kebutuhan produk yang pada repositori ini bernama `docs/product-requirement.md` (terutama **FR-01**, **FR-02**, **FR-04**, dan **FR-09**).

| Metode   | Path                         | Kebutuhan (`docs/product-requirement.md`)                                        | Kode Status yang Mungkin          |
| :------- | :--------------------------- | :------------------------------------------------------------------------------- | :-------------------------------- |
| `GET`    | `/api/v1/projects`           | **FR-01** (Eksplorasi daftar proyek terbuka dengan paginasi & filter kategori)   | `200`, `400`, `500`               |
| `POST`   | `/api/v1/projects`           | **FR-09** (Publikasi proyek baru oleh Klien)                                     | `201`, `400`, `422`, `500`        |
| `GET`    | `/api/v1/projects/{id}`      | **FR-02** (Visualisasi detail spesifikasi proyek berdasarkan ID)                 | `200`, `400`, `404`, `500`        |
| `PATCH`  | `/api/v1/projects/{id}`      | **FR-09** (Pembaruan parsial data/status proyek milik Klien)                     | `200`, `400`, `404`, `422`, `500` |
| `DELETE` | `/api/v1/projects/{id}`      | **FR-09** (Penghapusan proyek apabila belum memiliki penawaran/bid)              | `204`, `400`, `404`, `409`, `500` |
| `GET`    | `/api/v1/projects/{id}/bids` | **FR-04**, **FR-09** (Daftar penawaran/lamaran mahasiswa yang masuk pada proyek) | `200`, `400`, `404`, `500`        |

> **Catatan:** Metode HTTP yang tidak diekspor pada suatu Route Handler (misalnya `PUT /api/v1/projects/{id}`) secara otomatis mengembalikan `405 Method Not Allowed` oleh Next.js App Router, dan `OPTIONS` mengembalikan `204 No Content` beserta header `Allow`.

---

## 2. Implementasi Route Handler dan Validasi

### A. Struktur Direktori `app/api/v1/`

```text
app/api/v1/
└── projects/
    ├── route.ts               # GET (daftar + paginasi/filter) & POST (buat proyek baru)
    └── [id]/
        ├── route.ts           # GET (detail), PATCH (ubah parsial), DELETE (hapus aman)
        └── bids/
            └── route.ts       # GET (daftar Bid milik suatu Project, terurut terbaru)
```

- `app/api/v1/projects/route.ts`: Memvalidasi parameter kueri menggunakan `skemaKueriProject`, menjalankan `prisma.$transaction([prisma.project.findMany(...), prisma.project.count(...)])` agar data dan `meta.total` konsisten dalam satu transaksi, serta menangani `POST` dengan `bacaJson()` + `skemaProjectBaru` dan menyertakan header `Location: /api/v1/projects/${project.id}` pada respons `201`.
- `app/api/v1/projects/[id]/route.ts`: Mengekstrak `id` secara asinkron (`await params` pada Next.js 16) melalui `bacaId()`, menangani `GET`, `PATCH` (menangkap `Prisma.PrismaClientKnownRequestError` kode `P2025` menjadi `404`), dan `DELETE` (memeriksa `prisma.bid.count({ where: { projectId: id } })` sebelum menghapus; mengembalikan `409 Conflict` jika masih ada Bid).
- `app/api/v1/projects/[id]/bids/route.ts`: Memvalidasi `id` dengan `bacaId()`, mengambil proyek beserta relasi `bids` terurut `createdAt: "desc"`, mengembalikan `404` jika proyek tidak ada, dan `200 { data: project.bids }` jika ditemukan.

### B. Helper Problem Details (`lib/api/problem.ts`)

Seluruh respons galat API diseragamkan melalui helper di `lib/api/problem.ts`:

```typescript
import { z } from "zod";
import { skemaId } from "@/lib/skema";

export type ProblemExtra = Record<string, unknown>;

export function problem(
  status: number,
  title: string,
  extra?: ProblemExtra,
): Response {
  return Response.json(
    {
      type: "about:blank",
      title,
      status,
      ...extra,
    },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json",
      },
    },
  );
}

export function galatValidasi(error: z.ZodError): Response {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return problem(422, "Unprocessable Content", {
    detail: formErrors[0] ?? "Data permintaan tidak memenuhi aturan validasi.",
    errors: fieldErrors,
  });
}

export type BacaJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; res: Response };

export async function bacaJson(request: Request): Promise<BacaJsonResult> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      res: problem(400, "Bad Request", {
        detail: "Body permintaan harus berupa JSON yang valid.",
      }),
    };
  }
}

export async function bacaId(
  params: Promise<{ id: string }>,
): Promise<string | null> {
  const { id } = await params;
  const parsed = skemaId.safeParse(id);
  return parsed.success ? parsed.data : null;
}
```

### C. Skema Validasi Zod (`lib/skema.ts`)

Skema API ditambahkan pada `lib/skema.ts` tanpa mengubah skema formulir & Server Actions Modul 5/6 (`skemaProyek`, `skemaPenawaran`, `skemaLogin`, `skemaRegister`), serta tetap menggunakan `KATEGORI_PROYEK` sebagai _Single Source of Truth_:

1. **Body `POST` (`skemaProjectBaru`)**: Berbasis `skemaProjectDasar` dengan field wajib `title` (5–100 karakter), `category` (`enum KATEGORI_PROYEK`), `description` (20–2000 karakter), `budget` (integer 50.000–50.000.000), `deadline` (`z.coerce.date()`), serta field opsional `isCampusOnly`, `campusName` (nullable, 3–120), `skills` (nullable, maks 300), dan `status` (`enum STATUS_PROYEK`: `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`). Dilengkapi `.superRefine()` untuk memastikan `campusName` terisi jika `isCampusOnly: true` dan `deadline` berada di masa depan.
2. **Body `PATCH` (`skemaProjectUbah`)**: Dibangun dari `skemaProjectDasar.partial().refine((o) => Object.keys(o).length > 0, { error: "Kirim minimal satu field yang diubah." })`. `skemaProjectDasar` sengaja tidak memasang `.default(...)` agar payload kosong `{}` tidak tersuntik nilai default dan tetap ditolak `422`.
3. **Parameter Path (`skemaId`)**: Menggunakan `z.union([z.cuid(), z.string().regex(/^seed-proj-\d{3,}$/)])`. Keputusan ini diambil karena `prisma/schema.prisma` menggunakan `@default(cuid())` untuk record baru hasil `POST`/Server Action, sedangkan `prisma/seed.ts` menggunakan ID deterministik kustom (`seed-proj-001` s.d. `seed-proj-006`). Input tidak valid seperti `"abc"`, `"0"`, `"-3"`, atau string berspasi/simbol tetap ditolak `400`.
4. **Parameter Kueri (`skemaKueriProject`)**: `halaman` (integer $\ge 1$, default `1`), `batas` (integer $1\text{–}50$, default `10`), dan `kategori` (opsional, `enum KATEGORI_PROYEK`).

### D. Aturan Pemetaan Kondisi ke Kode Status HTTP

| Kondisi / Kegagalan                                                                                                |         Kode Status         | Penyebab & Penanganan                                                                                              |
| :----------------------------------------------------------------------------------------------------------------- | :-------------------------: | :----------------------------------------------------------------------------------------------------------------- |
| Parameter `id` gagal `skemaId`, parameter kueri gagal `skemaKueriProject`, atau body JSON rusak (`bacaJson` gagal) |      `400 Bad Request`      | Sintaks atau format masukan tidak valid sebelum masuk ke logika domain.                                            |
| `findUnique` mengembalikan `null` atau `update`/`delete` melempar Prisma `P2025`                                   |       `404 Not Found`       | Resource proyek dengan `id` valid tidak ditemukan di basis data (menyertakan `instance`).                          |
| Metode HTTP tidak diekspor pada `route.ts` (mis. `PUT`)                                                            |  `405 Method Not Allowed`   | Ditangani otomatis oleh Next.js App Router berdasarkan ekspor fungsi HTTP.                                         |
| `DELETE /projects/{id}` saat `prisma.bid.count({ where: { projectId: id } }) > 0`                                  |       `409 Conflict`        | Mencegah penghapusan proyek yang masih memiliki penawaran aktif (menghindari `P2003` karena `onDelete: Restrict`). |
| JSON valid, tetapi gagal `skemaProjectBaru` atau `skemaProjectUbah` (termasuk `{}`)                                | `422 Unprocessable Content` | Aturan validasi domain/bisnis gagal; mengembalikan `errors` (`fieldErrors`).                                       |
| Galat tak terduga pada koneksi/eksekusi basis data                                                                 | `500 Internal Server Error` | Ditangkap blok `catch` tanpa membocorkan stack trace, kueri SQL, atau pesan internal Prisma.                       |

---

## 3. Format Galat Problem Details

Seluruh respons galat menggunakan media type `application/problem+json` sesuai **RFC 9457**. Berikut adalah output aktual lengkap dari `curl.exe -i` untuk keempat status error utama:

### A. `400 Bad Request` (`GET /api/v1/projects/abc`)

```http
HTTP/1.1 400 Bad Request
vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
content-type: application/problem+json
Date: Mon, 30 Nov 2026 06:42:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"type":"about:blank","title":"Bad Request","status":400,"detail":"Format ID proyek tidak valid."}
```

### B. `404 Not Found` (`GET /api/v1/projects/cm3x9tidakada000000000001`)

```http
HTTP/1.1 404 Not Found
vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
content-type: application/problem+json
Date: Mon, 30 Nov 2026 06:42:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"type":"about:blank","title":"Not Found","status":404,"detail":"Proyek tidak ditemukan.","instance":"/api/v1/projects/cm3x9tidakada000000000001"}
```

### C. `409 Conflict` (`DELETE /api/v1/projects/seed-proj-001`)

```http
HTTP/1.1 409 Conflict
vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
content-type: application/problem+json
Date: Mon, 30 Nov 2026 06:42:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"type":"about:blank","title":"Conflict","status":409,"detail":"Proyek tidak dapat dihapus karena masih memiliki 2 penawaran (bid) terkait.","instance":"/api/v1/projects/seed-proj-001"}
```

### D. `422 Unprocessable Content` (`POST /api/v1/projects` dengan data melanggar aturan validasi)

```http
HTTP/1.1 422 Unprocessable Entity
vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
content-type: application/problem+json
Date: Mon, 30 Nov 2026 06:43:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"type":"about:blank","title":"Unprocessable Content","status":422,"detail":"Data permintaan tidak memenuhi aturan validasi.","errors":{"title":["Judul proyek minimal 5 karakter"],"category":["Pilih kategori proyek yang valid"],"description":["Deskripsi kebutuhan proyek minimal 20 karakter"],"budget":["Anggaran minimal Rp50.000"]}}
```

---

## 4. Spesifikasi OpenAPI

- **Berkas Kontrak OpenAPI 3.1.0:** [openapi.yaml](../api/openapi.yaml)
- **Dokumentasi HTML Statis (Redoc):** [index.html](../api/index.html)
- **Konfigurasi Linter:** `redocly.yaml` (`extends: recommended`, `no-server-example.com: off`)

![Tampilan Dokumentasi Redocly API Studance](image/modul-08/ss-01-redocly-docs.png)

### Keluaran Aktual Redocly CLI (`npx @redocly/cli lint docs/api/openapi.yaml`)

```text
v20.11.0
npm WARN EBADENGINE Unsupported engine {
npm WARN EBADENGINE   package: '@redocly/cli@2.84.0',
npm WARN EBADENGINE   required: { npm: '>=10', node: '>=22.12.0 || >=20.19.0 <21.0.0' },
npm WARN EBADENGINE   current: { node: 'v20.11.0', npm: '10.2.4' }
}

⚠️ Warning: failed to satisfy expected node version. Expected: ">=22.12.0 || >=20.19.0 <21.0.0", Current "v20.11.0"
...
validating docs\api\openapi.yaml...
docs\api\openapi.yaml: validated in 51ms

Woohoo! Your API description is valid. 🎉
```

### Selisih yang Ditemukan antara Spesifikasi dan Kode, beserta Perbaikannya

1. **Struktur properti `errors` pada respons `422` (`galatValidasi` di `lib/api/problem.ts`):**
   - **Temuan:** Pada implementasi awal, fungsi `galatValidasi()` membungkus seluruh hasil `z.flattenError(error)` menjadi `errors: { formErrors, fieldErrors }` dan selalu mengisi `detail` dengan pesan statis. Struktur bersarang `{ formErrors, fieldErrors }` ini tidak selaras dengan ekspektasi map datar `errors` per field pada kontrak `Problem.properties.errors` di `docs/api/openapi.yaml` (maupun pesan form-level saat `PATCH {}`).
   - **Perbaikan:** Mengubah `galatValidasi()` di `lib/api/problem.ts` untuk membongkar `const { formErrors, fieldErrors } = z.flattenError(error);`, lalu mengembalikan `detail: formErrors[0] ?? "Data permintaan tidak memenuhi aturan validasi."` dan `errors: fieldErrors`.
   - **Verifikasi Ulang:** Pengujian ulang `curl.exe -i` pada kasus `422` (Uji #6) membuktikan `errors` kini berupa map datar `{"title":[...],"category":[...],"description":[...],"budget":[...]}` sesuai `openapi.yaml`.

---

## 5. Hasil Pengujian Manual

### A. Pengujian CLI (`curl.exe -i` terhadap `http://localhost:3000/api/v1`)

| No  | Permintaan                                                         |     Status Harapan      |                                      Status Aktual                                       | Hasil |
| :-: | :----------------------------------------------------------------- | :---------------------: | :--------------------------------------------------------------------------------------: | :---: |
|  1  | `GET /projects?halaman=1&batas=2`                                  |          `200`          |                                         `200 OK`                                         | Lulus |
|  2  | `GET /projects?kategori=Web%20Development`                         |          `200`          |                                         `200 OK`                                         | Lulus |
|  3  | `GET /projects?batas=500`                                          |          `400`          |                                    `400 Bad Request`                                     | Lulus |
|  4  | `POST /projects` (JSON valid; `NEW_ID=cmx2whrr50000cgmlve912qhc`)  |   `201` + `Location`    |          `201 Created` + `location: /api/v1/projects/cmx2whrr50000cgmlve912qhc`          | Lulus |
|  5  | `POST /projects` (JSON rusak `{"title":`)                          |          `400`          |                                    `400 Bad Request`                                     | Lulus |
|  6  | `POST /projects` (kategori tidak dikenal & field terlalu pendek)   |          `422`          |                                `422 Unprocessable Entity`                                | Lulus |
|  7  | `GET /projects/seed-proj-001`                                      |          `200`          |                                         `200 OK`                                         | Lulus |
|  8  | `GET /projects/abc`                                                |          `400`          |                                    `400 Bad Request`                                     | Lulus |
|  9  | `GET /projects/cm3x9tidakada000000000001`                          |          `404`          |                                     `404 Not Found`                                      | Lulus |
| 10  | `PATCH /projects/cmx2whrr50000cgmlve912qhc` (`{"budget":3000000}`) |          `200`          |                                         `200 OK`                                         | Lulus |
| 11  | `PATCH /projects/cmx2whrr50000cgmlve912qhc` (body kosong `{}`)     |          `422`          |                                `422 Unprocessable Entity`                                | Lulus |
| 12  | `DELETE /projects/cmx2whrr50000cgmlve912qhc` lalu ulangi `DELETE`  |     `204` -> `404`      |                           `204 No Content` -> `404 Not Found`                            | Lulus |
| 13  | `DELETE /projects/seed-proj-001` (memiliki 2 Bid)                  |          `409`          |                                      `409 Conflict`                                      | Lulus |
| 14  | `GET /projects/seed-proj-001/bids`                                 |          `200`          |                                         `200 OK`                                         | Lulus |
| 15  | `PUT /projects/seed-proj-001` & `OPTIONS /projects/seed-proj-001`  | `405` & `204` (`Allow`) | `405 Method Not Allowed` & `204 No Content` (`allow: DELETE, GET, HEAD, OPTIONS, PATCH`) | Lulus |

**Persentase Kelulusan `curl.exe -i`:** **100% (15 / 15 kasus uji lulus)** — melampaui target minimal 90%.

### B. Pengujian API Client (Thunder Client Collection Runner)

Pengujian tambahan menggunakan **Thunder Client** di VS Code menjalankan koleksi 6 skenario endpoint utama (`GET /projects`, `POST /projects`, `GET /projects/{id}`, `PATCH /projects/{id}`, `DELETE /projects/{id}` konflik `409`, dan `GET /projects/{id}/bids`) dengan hasil **6/6 kasus lulus (100%)** serta memverifikasi struktur respons `application/problem+json`.

![Thunder Client Collection Runner 6/6 Lulus](image/modul-08/ss-02-api-client-runner.png)

![Thunder Client Respons Problem Details](image/modul-08/ss-03-problem-details.png)

---

## 6. Keputusan Teknis dan Kendala

1. **Pemilihan `400 Bad Request` vs `422 Unprocessable Content` (RFC 9110 & RFC 9457):**
   - Merujuk **RFC 9110 §15.5.1**, `400 Bad Request` digunakan ketika permintaan tidak dapat dipahami server karena sintaks atau bentuk dasarnya rusak—yakni body bukan JSON valid (`bacaJson`), parameter path `id` tidak sesuai pola `skemaId`, atau parameter kueri (`halaman`, `batas`, `kategori`) tidak valid.
   - Merujuk **RFC 9110 §15.5.23**, `422 Unprocessable Content` digunakan ketika tipe media (`application/json`) dan sintaks JSON sudah benar, tetapi isi semantiknya gagal memenuhi aturan validasi domain Zod (`skemaProjectBaru` / `skemaProjectUbah`, termasuk payload `{}`).
   - Keduanya (bersama `404`, `409`, dan `500`) dikembalikan seragam menggunakan format **RFC 9457** (`Content-Type: application/problem+json`) agar klien API dapat mem-parsing `type`, `title`, `status`, `detail`, `instance`, dan `errors` secara konsisten.

2. **Pemilihan `409 Conflict` pada `DELETE /api/v1/projects/{id}` (RFC 9110 §15.5.10):**
   - Pada `prisma/schema.prisma`, relasi `Bid.project` menggunakan `onDelete: Restrict`. Jika `prisma.project.delete` langsung dipanggil pada proyek yang memiliki penawaran, basis data akan menolak dengan galat foreign key `P2003`.
   - Dengan menghitung `prisma.bid.count({ where: { projectId: id } })` terlebih dahulu dan mengembalikan `409 Conflict` (_Conflict with the current state of the target resource_ — **RFC 9110 §15.5.10**) disertai jumlah Bid terkait, sistem mencegah penghapusan diam-diam (_silent cascade_), menjaga integritas riwayat penawaran mahasiswa, serta memberi pesan yang jelas kepada klien.

3. **Batas Maksimum Paginasi (`batas <= 50`) dan Konsistensi Transaksi:**
   - `skemaKueriProject` menetapkan nilai bawaan `batas = 10` dan batas atas keras `batas <= 50`. Pembatasan ini melindungi server dan basis data PostgreSQL dari _unbounded query_ atau potensi _Denial of Service_ akibat permintaan payload raksasa (misal `?batas=500` langsung ditolak `400`).
   - Eksekusi `prisma.$transaction([findMany, count])` menjamin daftar `data` dan nilai `meta.total` dibaca pada titik konsistensi yang sama (_snapshot consistency_).

4. **Struktur Path `/api/v1/projects` dan `/api/v1/projects/{id}/bids` serta `skemaId`:**
   - Prefiks `/api/v1` memisahkan kontrak API dari rute halaman UI (`app/projects/...`) serta menyediakan ruang evolusi versi API tanpa memutus klien lama.
   - Sub-resource `/projects/{id}/bids` merepresentasikan hubungan kepemilikan hierarkis bahwa setiap `Bid` selalu berada di bawah konteks `Project`.
   - `skemaId` menggabungkan `z.cuid()` dan pola regex `^seed-proj-\d{3,}$` agar endpoint dapat melayani baik data hasil seeding (`seed-proj-001` s.d. `seed-proj-006`) maupun data baru yang dibuat via API/Server Action (`@default(cuid())`).

5. **Kendala yang Ditemui dan Solusinya:**
   - **Versi Node.js Lokal (`v20.11.0`) vs Redocly CLI & Prisma 7:** `@redocly/cli` menampilkan peringatan `EBADENGINE` karena mengharapkan Node `>=20.19.0` atau `>=22.12.0`, namun validasi dan `build-docs` tetap berjalan normal (exit code `0`) pada Node `v20.11.0`.
   - **Port PostgreSQL Docker (`5433`) vs `.env` (`5432`):** Layanan PostgreSQL pada `docker-compose.yml` dipetakan ke port host `5433:5432`; memastikan `DATABASE_URL` pada `.env` mengarah ke port `5433` menyelesaikan kegagalan koneksi saat `prisma` dan API lokal dijalankan.
   - **Alias `curl` di PowerShell vs `curl.exe`:** Di Windows PowerShell, perintah `curl` merupakan alias `Invoke-WebRequest`, dan pengiriman JSON langsung via argumen `-d` berisiko menghilangkan tanda kutip ganda. Solusinya adalah memanggil `curl.exe -i` secara eksplisit serta mengalirkan payload JSON melalui _standard input_ (`--data-binary "@-"`).

---

## 7. Catatan Pemanfaatan AI

- **Alat yang Digunakan:** Antigravity IDE dengan asisten AI Gemini (peran _Lead Architect & Project Mentor_).
- **Bagian yang Dibantu:**
  - Perancangan struktur 6 endpoint `/api/v1/projects` dan pemetaan kontrak error RFC 9457 pada `lib/api/problem.ts`.
  - Penambahan skema validasi API (`skemaProjectBaru`, `skemaProjectUbah`, `skemaKueriProject`, `skemaId`) di `lib/skema.ts`.
  - Penyusunan spesifikasi OpenAPI 3.1.0 (`docs/api/openapi.yaml`) dan konfigurasi `redocly.yaml`.
  - Eksekusi skrip pengujian `curl.exe -i` dan penyusunan dokumen teknis `docs/praktikum/modul-08.md`.
- **Cara Verifikasi Mandiri oleh Pengembang:**
  1. Memeriksa kompilasi TypeScript dan aturan linter: `npx tsc --noEmit` (0 error) dan `npm run lint` (0 error).
  2. Memvalidasi kontrak OpenAPI dan membangkitkan dokumentasi statis: `npx @redocly/cli lint docs/api/openapi.yaml` (`validated in 51ms`, 0 error) dan `build-docs`.
  3. Menguji langsung seluruh 15 skenario `curl.exe -i` terhadap server lokal `http://localhost:3000/api/v1` (15/15 lulus) serta 6 skenario pada Thunder Client Collection Runner (6/6 lulus).
  4. Melakukan pengecekan silang manual antara respons aktual `422` dan skema `Problem.properties.errors` pada `docs/api/openapi.yaml`, lalu memperbaiki `galatValidasi()` di `lib/api/problem.ts` dan menguji ulang kasus `422`.
