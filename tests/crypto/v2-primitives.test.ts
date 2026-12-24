import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { deriveSubkey } from '@/lib/crypto/key-manager';
import { buildKtmAad, buildProposalAad, openData, sealData } from '@/lib/crypto/symmetric';
import { generateOtp, verifyOtp } from '@/lib/crypto/otp';
import {
  generateEd25519KeyPair,
  hashDeliverableBuffer,
  signCompletionProof,
  verifyCompletionProof,
} from '@/lib/crypto/signature';
import { hashPassword, verifyPassword } from '@/lib/auth/password';

describe('Studance v2 Cryptography Primitives (ADR-01..ADR-04)', () => {
  it('derives distinct HKDF-SHA256 subkeys per purpose', () => {
    const master = randomBytes(32);
    const kProp = deriveSubkey('proposal-encryption', master);
    const kKtm = deriveSubkey('ktm-encryption', master);
    const kOtp = deriveSubkey('otp-verification', master);
    const kAudit = deriveSubkey('audit-log-chain', master);

    expect(kProp.equals(kKtm)).toBe(false);
    expect(kProp.equals(kOtp)).toBe(false);
    expect(kOtp.equals(kAudit)).toBe(false);
  });

  it('seals and opens AES-256-GCM with strict AAD context binding', () => {
    const master = randomBytes(32);
    const aad = buildProposalAad('proj-1', 'stu-1');
    const sealed = sealData('Penawaran rahasia Rp1.500.000', 'proposal-encryption', aad, master);

    const opened = openData(sealed, 'proposal-encryption', aad, master);
    expect(opened.toString('utf-8')).toBe('Penawaran rahasia Rp1.500.000');

    // Context swapping harus gagal (fail-closed)
    const wrongAad = buildProposalAad('proj-1', 'stu-2');
    expect(() => openData(sealed, 'proposal-encryption', wrongAad, master)).toThrow();

    const ktmAad = buildKtmAad('user-1', 'ver-1');
    const ktmSealed = sealData(Buffer.from('ktm-bytes'), 'ktm-encryption', ktmAad, master);
    expect(openData(ktmSealed, 'ktm-encryption', ktmAad, master).toString('utf-8')).toBe(
      'ktm-bytes'
    );
  });

  it('generates and verifies 6-digit OTP via HMAC-SHA256 with TTL', () => {
    const master = randomBytes(32);
    const now = new Date('2026-12-25T00:00:00.000Z');
    const generated = generateOtp('user-1', 'mhs@universitaspertamina.ac.id', {
      now,
      masterKey: master,
    });

    expect(generated.code).toMatch(/^\d{6}$/);
    expect(
      verifyOtp(
        generated.code,
        {
          userId: 'user-1',
          email: 'mhs@universitaspertamina.ac.id',
          expiresAt: generated.expiresAt,
        },
        generated.mac,
        { now: new Date(now.getTime() + 5 * 60_000), masterKey: master }
      )
    ).toBe(true);

    // Kedaluwarsa (> 15 menit)
    expect(
      verifyOtp(
        generated.code,
        {
          userId: 'user-1',
          email: 'mhs@universitaspertamina.ac.id',
          expiresAt: generated.expiresAt,
        },
        generated.mac,
        { now: new Date(now.getTime() + 16 * 60_000), masterKey: master }
      )
    ).toBe(false);
  });

  it('signs and verifies Ed25519 completion proof and rejects revoked keys', () => {
    const { publicKeyPem, privateKeyPem } = generateEd25519KeyPair();
    const keyId = 'studance-ed25519-test-202612';
    const deliverableSha256 = hashDeliverableBuffer(Buffer.from('deliverable-v1'));

    const proof = signCompletionProof(
      {
        orderId: 'ord-1',
        orderType: 'SERVICE',
        clientId: 'cli-1',
        providerId: 'pro-1',
        amountIdr: 500_000,
        approvedAt: '2026-12-25T00:00:00.000Z',
        deliverableSha256,
      },
      privateKeyPem,
      keyId
    );

    expect(
      verifyCompletionProof(
        {
          keyId: proof.keyId,
          canonicalPayload: proof.canonicalPayload,
          signature: proof.signature,
          expectedDeliverableSha256: deliverableSha256,
        },
        publicKeyPem,
        []
      ).valid
    ).toBe(true);

    // Kunci dicabut -> fail-closed meskipun signature valid
    const revoked = verifyCompletionProof(
      {
        keyId: proof.keyId,
        canonicalPayload: proof.canonicalPayload,
        signature: proof.signature,
      },
      publicKeyPem,
      [keyId]
    );
    expect(revoked.valid).toBe(false);
    expect(revoked.reason).toBe('KEY_REVOKED');
  });

  it('hashes and verifies password with Argon2id (salted)', async () => {
    const h1 = await hashPassword('StudanceTest#2026!');
    const h2 = await hashPassword('StudanceTest#2026!');
    expect(h1).toContain('$argon2id$');
    expect(h1).not.toBe(h2);
    expect(await verifyPassword(h1, 'StudanceTest#2026!')).toBe(true);
    expect(await verifyPassword(h1, 'WrongPassword!')).toBe(false);
  });
});
