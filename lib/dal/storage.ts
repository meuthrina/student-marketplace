/**
 * File ini berfungsi sebagai pengelola penyimpanan berkas fisik privat (Private Storage)
 * di luar folder `public/` Next.js: menyimpan file dengan nama UUID acak dan izin akses
 * ketat (0o600/0o700), serta membaca berkas dengan perlindungan ketat terhadap serangan
 * Path Traversal.
 */

// Memastikan operasi baca/tulis sistem berkas server tidak pernah terbawa ke kode klien
import 'server-only';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { DalError } from './errors';

/**
 * Direktori volume privat DS3 (wajib di luar `public/`).
 * Menggunakan variabel lingkungan `STUDANCE_STORAGE_DIR` jika disetel,
 * atau fallback ke `~/.studance/storage` agar terpisah dari kode sumber repositori.
 */
export function getStorageRoot(): string {
  return (
    process.env.STUDANCE_STORAGE_DIR?.trim() ||
    path.join(os.homedir(), '.studance', 'storage')
  );
}

/**
 * Menyimpan buffer biner ke direktori kategori di dalam DS3 dengan nama UUID acak.
 * Mengembalikan `storagePath` relatif terhadap `getStorageRoot()` (dengan pemisah `/`).
 */
export function writePrivateFile(
  categoryDir: 'ktm' | 'deliverables' | 'chat' | 'proposals',
  extension: '.pdf' | '.png' | '.jpg' | '.bin',
  content: Buffer
): string {
  // Gunakan nama file UUID acak agar aman dari tabrakan nama maupun karakter berbahaya
  const root = getStorageRoot();
  const relPath = path.join(categoryDir, `${randomUUID()}${extension}`);
  const fullPath = path.resolve(root, relPath);

  // Pastikan path tujuan tidak keluar dari batas folder root penyimpanan privat
  if (!fullPath.startsWith(path.resolve(root) + path.sep)) {
    throw new DalError(400, 'INVALID_STORAGE_PATH', 'Path penyimpanan berkas tidak valid.');
  }

  // Buat folder kategori (izin khusus pemilik 0o700) dan tulis file tanpa menimpa (flag 'wx')
  fs.mkdirSync(path.dirname(fullPath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(fullPath, content, { mode: 0o600, flag: 'wx' });

  // Seragamkan pemisah path menjadi '/' agar konsisten di database lintas OS (Windows/Linux)
  return relPath.replace(/\\/g, '/');
}

/**
 * Membaca buffer biner dari DS3 dengan pencegahan path traversal.
 * Memblokir akses jika `storagePath` mencoba keluar dari direktori `getStorageRoot()`.
 */
export function readPrivateFile(storagePath: string): Buffer {
  const root = path.resolve(getStorageRoot());
  const fullPath = path.resolve(root, storagePath);

  // Cek batas direktori: tolak jika hasil resolve keluar dari root (misal '../../.env')
  if (!fullPath.startsWith(root + path.sep)) {
    throw new DalError(403, 'PATH_TRAVERSAL_BLOCKED', 'Akses path berkas ditolak.');
  }
  if (!fs.existsSync(fullPath)) {
    throw new DalError(404, 'FILE_BLOB_NOT_FOUND', 'Berkas fisik tidak ditemukan di penyimpanan privat.');
  }

  return fs.readFileSync(fullPath);
}
