/**
 * File lib/crypto/symmetric.ts berfungsi sebagai modul enkripsi simetris terautentikasi
 * (AEAD) menggunakan algoritma AES-256-GCM untuk mengamankan data sensitif (seperti
 * proposal proyek dan foto KTM) lengkap dengan perlindungan integritas data (AuthTag)
 * dan pengikatan konteks (AAD) agar data tidak bisa ditukar antar-pengguna atau proyek.
 */

/**
 * Modul Enkripsi Terautentikasi AES-256-GCM (NIST SP 800-38D)
 * Platform: Studance (Student Freelance Marketplace)
 * Acuan: KEPUTUSAN.md (ADR-03 — Proposal Proyek & Foto KTM)
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { deriveSubkey, type KeyPurpose } from './key-manager';
import { normalizeNfcString } from './input-validator';

// Konstanta parameter kriptografi AES-256-GCM sesuai standar NIST SP 800-38D
export const ALGORITHM = 'aes-256-gcm';
export const NONCE_LENGTH = 12; // 96-bit IV/Nonce unik per enkripsi
export const TAG_LENGTH = 16;   // 128-bit Authentication Tag untuk cek integritas
export const KEY_LENGTH = 32;   // 256-bit ukuran kunci simetris
export const DEFAULT_KEY_VERSION = 'v1';

// Struktur paket terenkripsi berformat Base64 yang siap disimpan ke kolom database Prisma
export interface SealedPacket {
  ciphertext: string;
  nonce: string;
  authTag: string;
  keyVersion: string;
}

// Membuat string AAD standar untuk mengikat data proposal ke ID proyek dan ID mahasiswa tertentu
export function buildProposalAad(projectId: string, studentId: string): string {
  const normProjectId = normalizeNfcString(projectId, 'ProjectId');
  const normStudentId = normalizeNfcString(studentId, 'StudentId');
  return `proposal|proyek:${normProjectId}|student:${normStudentId}`;
}

// Membuat string AAD standar untuk mengikat foto KTM ke ID pengguna dan ID verifikasi tertentu
export function buildKtmAad(userId: string, verificationId: string): string {
  const normUserId = normalizeNfcString(userId, 'UserId');
  const normVerificationId = normalizeNfcString(verificationId, 'VerificationId');
  return `ktm|user:${normUserId}|req:${normVerificationId}`;
}

// Menghasilkan kunci simetris acak 256-bit (32 byte)
export function generateSymmetricKey(): Buffer {
  return randomBytes(KEY_LENGTH);
}

// Mengenkripsi data menjadi satu Buffer utuh: [Nonce (12B) || Ciphertext || AuthTag (16B)]
export function encryptPayload(
  key: Buffer,
  plaintext: Buffer | string,
  aad?: Buffer | string
): Buffer {
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH) {
    throw new Error(
      `InvalidKeyLength: Panjang kunci simetris wajib ${KEY_LENGTH} byte (256 bit), diterima: ${key ? key.length : 0} byte`
    );
  }

  // Buat nonce acak baru di setiap operasi enkripsi agar ciphertext selalu unik
  const nonce = randomBytes(NONCE_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, nonce);

  // Sisipkan AAD (jika ada) agar ikut diautentikasi oleh AuthTag tanpa ikut dienkripsi
  if (aad !== undefined) {
    const aadBuffer = Buffer.isBuffer(aad) ? aad : Buffer.from(aad.normalize('NFC'), 'utf-8');
    cipher.setAAD(aadBuffer);
  }

  const plaintextBuffer = Buffer.isBuffer(plaintext)
    ? plaintext
    : Buffer.from(plaintext.normalize('NFC'), 'utf-8');

  const ciphertext = Buffer.concat([cipher.update(plaintextBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([nonce, ciphertext, authTag]);
}

// Memecah paket Buffer [Nonce || Ciphertext || AuthTag] dan mendekripsinya secara fail-closed
export function decryptPayload(
  key: Buffer,
  encryptedPackage: Buffer,
  aad?: Buffer | string
): Buffer {
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH) {
    throw new Error(
      `InvalidKeyLength: Panjang kunci simetris wajib ${KEY_LENGTH} byte (256 bit), diterima: ${key ? key.length : 0} byte`
    );
  }

  const minPackageLength = NONCE_LENGTH + TAG_LENGTH;
  if (!Buffer.isBuffer(encryptedPackage) || encryptedPackage.length < minPackageLength) {
    throw new Error(
      `InvalidPayloadLength: Paket terenkripsi tidak valid, panjang minimal ${minPackageLength} byte (Nonce ${NONCE_LENGTH}B + Tag ${TAG_LENGTH}B)`
    );
  }

  // Ekstrak komponen nonce (12 byte awal), authTag (16 byte akhir), dan ciphertext (tengah)
  const nonce = encryptedPackage.subarray(0, NONCE_LENGTH);
  const authTag = encryptedPackage.subarray(encryptedPackage.length - TAG_LENGTH);
  const ciphertext = encryptedPackage.subarray(NONCE_LENGTH, encryptedPackage.length - TAG_LENGTH);

  const decipher = createDecipheriv(ALGORITHM, key, nonce);
  decipher.setAuthTag(authTag);

  if (aad !== undefined) {
    const aadBuffer = Buffer.isBuffer(aad) ? aad : Buffer.from(aad.normalize('NFC'), 'utf-8');
    decipher.setAAD(aadBuffer);
  }

  // Jika kunci, nonce, ciphertext, authTag, atau AAD berubah sedikit saja, decipher.final() akan melempar error
  try {
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch (error: unknown) {
    throw new Error('InvalidTag: Autentikasi integritas data gagal', { cause: error });
  }
}

// Helper tingkat tinggi: menurunkan subkunci via HKDF dan menghasilkan SealedPacket (Base64) untuk database
export function sealData(
  plaintext: Buffer | string,
  purpose: Extract<KeyPurpose, 'proposal-encryption' | 'ktm-encryption'>,
  aad: string,
  masterKey?: Buffer
): SealedPacket {
  const normAad = normalizeNfcString(aad, 'AAD');
  const subkey = deriveSubkey(purpose, masterKey);
  const nonce = randomBytes(NONCE_LENGTH);
  const cipher = createCipheriv(ALGORITHM, subkey, nonce);
  cipher.setAAD(Buffer.from(normAad, 'utf-8'));

  const inputBuffer = Buffer.isBuffer(plaintext)
    ? plaintext
    : Buffer.from(plaintext.normalize('NFC'), 'utf-8');

  const ciphertext = Buffer.concat([cipher.update(inputBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: ciphertext.toString('base64'),
    nonce: nonce.toString('base64'),
    authTag: authTag.toString('base64'),
    keyVersion: DEFAULT_KEY_VERSION,
  };
}

// Helper tingkat tinggi: memvalidasi panjang nonce/tag dari SealedPacket dan mendekripsinya dengan subkunci HKDF
export function openData(
  packet: SealedPacket,
  purpose: Extract<KeyPurpose, 'proposal-encryption' | 'ktm-encryption'>,
  aad: string,
  masterKey?: Buffer
): Buffer {
  const normAad = normalizeNfcString(aad, 'AAD');
  const subkey = deriveSubkey(purpose, masterKey);
  const nonce = Buffer.from(packet.nonce, 'base64');
  const authTag = Buffer.from(packet.authTag, 'base64');
  const ciphertext = Buffer.from(packet.ciphertext, 'base64');

  // Validasi ukuran komponen hasil decode Base64 sebelum diproses oleh decipher
  if (nonce.length !== NONCE_LENGTH) {
    throw new Error(`InvalidNonceLength: Panjang nonce wajib ${NONCE_LENGTH} byte.`);
  }
  if (authTag.length !== TAG_LENGTH) {
    throw new Error(`InvalidTagLength: Panjang authentication tag wajib ${TAG_LENGTH} byte.`);
  }

  const decipher = createDecipheriv(ALGORITHM, subkey, nonce);
  decipher.setAuthTag(authTag);
  decipher.setAAD(Buffer.from(normAad, 'utf-8'));

  try {
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch (error: unknown) {
    throw new Error('InvalidTag: Autentikasi integritas data gagal', { cause: error });
  }
}
