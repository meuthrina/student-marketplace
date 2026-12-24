/**
 * File lib/crypto/input-validator.ts berfungsi sebagai gerbang validasi dan normalisasi
 * masukan ketat di batas kriptografi (Trust Boundary) sebelum data diproses lebih lanjut,
 * mencegah properti asing (allowlist), inkonsistensi karakter Unicode (NFC), maupun
 * nilai angka tidak valid secara fail-closed.
 */

/**
 * Modul Validasi & Normalisasi Masukan di Batas Kriptografi (Trust Boundary)
 * Platform: Studance (Student Freelance Marketplace)
 * Mematuhi OWASP Input Validation Cheat Sheet & KEPUTUSAN.md (ADR-03)
 */

import { ProposalSecretPayload } from './proposal-vault';

// Custom error khusus untuk menandai kegagalan validasi masukan di batas kriptografi
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Memastikan masukan adalah string non-kosong dan menyeragamkannya ke format Unicode NFC
export function normalizeNfcString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`Invalid${fieldName}: ${fieldName} wajib berupa string.`);
  }
  const normalized = value.trim().normalize('NFC');
  if (normalized.length === 0) {
    throw new ValidationError(`Invalid${fieldName}: ${fieldName} tidak boleh kosong.`);
  }
  return normalized;
}

// Memastikan masukan berupa plain object dan menolak properti apa pun di luar allowlist
export function assertStrictObjectKeys(
  raw: unknown,
  allowedFields: ReadonlySet<string>,
  contextName = 'Input'
): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError(
      `Invalid${contextName}Structure: Masukan ${contextName} wajib berupa objek JSON terstruktur.`
    );
  }

  const record = raw as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!allowedFields.has(key)) {
      throw new ValidationError(
        `StrictAllowlistViolation: Properti asing '${key}' ditolak di batas kriptografi.`
      );
    }
  }
  return record;
}

// Memastikan nilai adalah bilangan bulat positif aman (> 0) dan menolak NaN, Infinity, bool, atau string
export function assertPositiveSafeInt(value: unknown, fieldName: string): number {
  if (
    typeof value === 'boolean' ||
    typeof value !== 'number' ||
    Number.isNaN(value) ||
    !Number.isFinite(value) ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new ValidationError(
      `Invalid${fieldName}: ${fieldName} wajib berupa bilangan bulat positif terhingga (bukan NaN/Infinity/bool/negatif).`
    );
  }
  return value;
}

// Daftar properti resmi yang diizinkan pada objek data rahasia proposal
const ALLOWED_PROPOSAL_FIELDS = new Set([
  'studentId',
  'proyekId',
  'nominalPenawaran',
  'durasiHari',
  'pesanProposal',
  'attachmentBuffer',
]);

// Memvalidasi dan menormalisasi seluruh field proposal sebelum masuk ke enkripsi proposal-vault
export function validateAndNormalizeProposalInput(raw: unknown): ProposalSecretPayload {
  // 1. Pastikan struktur objek bersih dari properti asing
  const record = assertStrictObjectKeys(raw, ALLOWED_PROPOSAL_FIELDS, 'Proposal');

  // 2. Normalisasi string dan validasi angka positif untuk setiap field wajib
  const studentId = normalizeNfcString(record.studentId, 'StudentId');
  const proyekId = normalizeNfcString(record.proyekId, 'ProyekId');
  const nominalPenawaran = assertPositiveSafeInt(record.nominalPenawaran, 'NominalPenawaran');
  const durasiHari = assertPositiveSafeInt(record.durasiHari, 'DurasiHari');
  const pesanProposal = normalizeNfcString(record.pesanProposal, 'PesanProposal');

  // 3. Jika lampiran file disertakan, pastikan formatnya benar-benar Buffer biner
  let attachmentBuffer: Buffer | undefined = undefined;
  if (record.attachmentBuffer !== undefined && record.attachmentBuffer !== null) {
    if (!Buffer.isBuffer(record.attachmentBuffer)) {
      throw new ValidationError(
        'InvalidAttachmentBuffer: attachmentBuffer wajib berupa instance Buffer biner yang valid.'
      );
    }
    attachmentBuffer = record.attachmentBuffer;
  }

  return {
    studentId,
    proyekId,
    nominalPenawaran,
    durasiHari,
    pesanProposal,
    attachmentBuffer,
  };
}
