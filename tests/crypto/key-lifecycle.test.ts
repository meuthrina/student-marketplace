import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPrivateKey, sign as cryptoSign, verify as cryptoVerify } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import {
  computePublicKeyFingerprint,
  evaluateProofAuditStatus,
  generateManagedEd25519KeyPair,
  loadManagedPrivateKey,
} from '@/lib/crypto/key-lifecycle';

// DER prefix standar RFC 8410 untuk membungkus raw 32-byte Ed25519 seed menjadi PKCS#8
const ED25519_PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');

describe('Ed25519 Key Lifecycle & RFC 8032 Standard Vector', () => {
  const tmpKeysDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studance-k3-keys-'));

  afterAll(() => {
    fs.rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  it('[RFC8032-TEST1] menghasilkan tanda tangan Ed25519 deterministik yang cocok persis dengan vektor resmi RFC 8032 §7.1 TEST 1', () => {
    const seedHex =
      '9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60';
    const expectedSigHex =
      'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e06522490155' +
      '5fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b';

    const pkcs8Der = Buffer.concat([ED25519_PKCS8_PREFIX, Buffer.from(seedHex, 'hex')]);
    const privateKey = createPrivateKey({ key: pkcs8Der, format: 'der', type: 'pkcs8' });
    const message = Buffer.alloc(0);

    const signature = cryptoSign(null, message, privateKey);
    expect(signature.toString('hex')).toBe(expectedSigHex);

    const publicKeyPem = createPrivateKey({ key: pkcs8Der, format: 'der', type: 'pkcs8' });
    expect(cryptoVerify(null, message, publicKeyPem, signature)).toBe(true);
  });

  it('membangkitkan pasangan kunci Ed25519 di os.tmpdir(), menghitung fingerprint SHA-256 kanonis, dan memuat kembali kunci privat', () => {
    const kid = 'studance-ed25519-unit-01';
    const generated = generateManagedEd25519KeyPair(kid, tmpKeysDir);

    expect(generated.kid).toBe(kid);
    expect(generated.publicKeyPem).toContain('BEGIN PUBLIC KEY');
    expect(generated.fingerprintSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(fs.existsSync(generated.privateKeyPath)).toBe(true);

    // Fingerprint tahan terhadap perbedaan format newline (CRLF vs LF)
    const crlfPem = generated.publicKeyPem.replace(/\n/g, '\r\n');
    expect(computePublicKeyFingerprint(crlfPem)).toBe(generated.fingerprintSha256);

    const loadedPriv = loadManagedPrivateKey(kid, tmpKeysDir);
    expect(loadedPriv).toContain('BEGIN PRIVATE KEY');
  });

  it('menolak path traversal pada kid saat membangkitkan atau memuat kunci', () => {
    expect(() => generateManagedEd25519KeyPair('../evil', tmpKeysDir)).toThrow();
    expect(() => generateManagedEd25519KeyPair('..\\evil', tmpKeysDir)).toThrow();
    expect(() => loadManagedPrivateKey('../evil', tmpKeysDir)).toThrow();
  });

  it('matriks evaluateProofAuditStatus mencakup 5 status audit secara akurat (fail-closed)', () => {
    const t1 = '2026-12-25T01:00:00.000Z';
    const cutoff = '2026-12-25T02:00:00.000Z';
    const t2 = '2026-12-25T02:00:00.000Z'; // tepat pada batas >= revokedSince
    const t3 = '2026-12-25T03:00:00.000Z';

    // ACTIVE + signature sah -> SAH
    expect(
      evaluateProofAuditStatus({
        signatureValid: true,
        keyRecord: { status: 'ACTIVE' },
        signedAt: t1,
      })
    ).toMatchObject({ valid: true, auditStatus: 'SAH' });

    // DEACTIVATED (rotasi) + signature sah -> SAH
    expect(
      evaluateProofAuditStatus({
        signatureValid: true,
        keyRecord: { status: 'DEACTIVATED' },
        signedAt: t1,
      })
    ).toMatchObject({ valid: true, auditStatus: 'SAH' });

    // REVOKED + signedAt < revokedSince -> SAH_SEBELUM_CABUT
    expect(
      evaluateProofAuditStatus({
        signatureValid: true,
        keyRecord: { status: 'REVOKED', revokedSince: cutoff },
        signedAt: t1,
      })
    ).toMatchObject({ valid: true, auditStatus: 'SAH_SEBELUM_CABUT' });

    // REVOKED + signedAt >= revokedSince -> MENCURIGAKAN
    expect(
      evaluateProofAuditStatus({
        signatureValid: true,
        keyRecord: { status: 'REVOKED', revokedSince: cutoff },
        signedAt: t2,
      })
    ).toMatchObject({ valid: false, auditStatus: 'MENCURIGAKAN' });

    expect(
      evaluateProofAuditStatus({
        signatureValid: true,
        keyRecord: { status: 'REVOKED', revokedSince: cutoff },
        signedAt: t3,
      })
    ).toMatchObject({ valid: false, auditStatus: 'MENCURIGAKAN' });

    // REVOKED tanpa revokedSince -> MENCURIGAKAN (fail-closed)
    expect(
      evaluateProofAuditStatus({
        signatureValid: true,
        keyRecord: { status: 'REVOKED', revokedSince: null },
        signedAt: t1,
      })
    ).toMatchObject({ valid: false, auditStatus: 'MENCURIGAKAN', reason: 'KEY_REVOKED' });

    // Signature tidak sah -> RUSAK
    expect(
      evaluateProofAuditStatus({
        signatureValid: false,
        keyRecord: { status: 'ACTIVE' },
        signedAt: t1,
        failureReason: 'SIGNATURE_INVALID',
      })
    ).toMatchObject({ valid: false, auditStatus: 'RUSAK' });

    // Kunci tidak ditemukan -> TIDAK_DIKENAL
    expect(
      evaluateProofAuditStatus({
        signatureValid: false,
        keyRecord: null,
        signedAt: t1,
      })
    ).toMatchObject({ valid: false, auditStatus: 'TIDAK_DIKENAL' });
  });
});
