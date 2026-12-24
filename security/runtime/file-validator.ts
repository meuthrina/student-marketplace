/**
 * File ini berfungsi sebagai validator keamanan berkas unggahan (seperti foto KTM
 * dan lampiran deliverables) yang memeriksa ukuran file, keamanan nama file, allowlist
 * ekstensi, serta kecocokan isi biner asli (Magic Bytes) secara fail-closed untuk
 * mencegah pemalsuan jenis file.
 */

/**
 * Validasi Berkas Unggahan (Allowlist Ekstensi + Magic Bytes Biner)
 * Platform: Studance (Student Freelance Marketplace)
 * Acuan: docs/arsitektur.md §5.5 & security/risk-register.md (R-13)
 */

import path from 'node:path';

// Daftar ekstensi berkas yang diizinkan dan batas ukuran default (5 MiB)
export const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'] as const;
export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

export const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024;

// Struktur hasil validasi berkas beserta tipe MIME terdeteksi dan alasan jika ditolak
export interface FileValidationResult {
  valid: boolean;
  detectedMimeType?: 'application/pdf' | 'image/png' | 'image/jpeg';
  normalizedExtension?: '.pdf' | '.png' | '.jpg';
  reason?: string;
}

// Urutan byte pembuka (Magic Bytes) khas untuk masing-masing format berkas
const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // Header "%PDF-"
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

// Mendeteksi tipe MIME asli berdasarkan beberapa byte awal isi biner berkas
function detectMimeFromMagicBytes(
  buffer: Buffer
): 'application/pdf' | 'image/png' | 'image/jpeg' | null {
  if (buffer.length >= PDF_MAGIC.length && buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    return 'application/pdf';
  }
  if (buffer.length >= PNG_MAGIC.length && buffer.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
    return 'image/png';
  }
  if (
    buffer.length >= JPEG_MAGIC.length &&
    buffer.subarray(0, JPEG_MAGIC.length).equals(JPEG_MAGIC)
  ) {
    return 'image/jpeg';
  }
  return null;
}

// Pemetaan tipe MIME yang seharusnya dimiliki oleh setiap ekstensi di allowlist
const EXTENSION_TO_MIME: Record<AllowedExtension, 'application/pdf' | 'image/png' | 'image/jpeg'> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

// Memvalidasi berkas unggahan secara ketat (ukuran, nama file, ekstensi, dan kecocokan magic bytes)
export function validateUploadedFile(
  originalName: string,
  buffer: Buffer,
  options?: { maxBytes?: number; allowedExtensions?: ReadonlyArray<AllowedExtension> }
): FileValidationResult {
  const maxBytes = options?.maxBytes ?? DEFAULT_MAX_FILE_BYTES;
  const allowedExts = options?.allowedExtensions ?? ALLOWED_EXTENSIONS;

  // 1. Cek keberadaan nama file, isi buffer tidak kosong, dan ukuran tidak melebihi batas
  if (!originalName || typeof originalName !== 'string') {
    return { valid: false, reason: 'FILENAME_MISSING' };
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, reason: 'EMPTY_FILE' };
  }
  if (buffer.length > maxBytes) {
    return { valid: false, reason: 'FILE_TOO_LARGE' };
  }

  // 2. Tolak nama berkas yang mengandung null byte atau pola path traversal ("..")
  if (originalName.includes('\0') || originalName.includes('..')) {
    return { valid: false, reason: 'INVALID_FILENAME' };
  }

  // 3. Pastikan ekstensi file terdaftar di dalam allowlist yang diizinkan
  const ext = path.extname(originalName).toLowerCase() as AllowedExtension;
  if (!allowedExts.includes(ext)) {
    return { valid: false, reason: 'EXTENSION_NOT_ALLOWED' };
  }

  // 4. Deteksi format asli lewat magic bytes dan pastikan cocok dengan ekstensi nama file
  const detectedMime = detectMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    return { valid: false, reason: 'MAGIC_BYTES_UNRECOGNIZED' };
  }

  const expectedMime = EXTENSION_TO_MIME[ext];
  if (detectedMime !== expectedMime) {
    return { valid: false, reason: 'EXTENSION_MIME_MISMATCH' };
  }

  // Seragamkan ekstensi .jpeg menjadi .jpg untuk konsistensi penyimpanan
  const normalizedExtension =
    ext === '.jpeg' ? '.jpg' : (ext as '.pdf' | '.png' | '.jpg');

  return {
    valid: true,
    detectedMimeType: detectedMime,
    normalizedExtension,
  };
}
