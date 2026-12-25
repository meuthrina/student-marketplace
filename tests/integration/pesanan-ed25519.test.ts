import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { db } from '@/lib/db';
import { auth } from '@/lib/auth/index';
import { generateEd25519KeyPair } from '@/lib/crypto/signature';
import { approveOrderAcc, createOrder, uploadDeliverables } from '@/lib/dal/pesanan';
import { verifyPortfolioProof } from '@/lib/dal/portofolio';

const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Integrasi: Alur Pesanan, Pencairan ACC & Verifikasi Ed25519', () => {
  const runId = randomUUID().slice(0, 8);
  const tmpStorage = fs.mkdtempSync(path.join(os.tmpdir(), 'studance-deliv-'));
  const prevMasterKey = process.env.STUDANCE_MASTER_KEY;
  const prevStorageDir = process.env.STUDANCE_STORAGE_DIR;
  const prevPrivKey = process.env.STUDANCE_ED25519_PRIVATE_KEY;

  const signingKeyId = `studance-ed25519-it-${runId}`;
  let clientId = '';
  let providerId = '';
  let strangerId = '';
  let serviceId = '';
  let packageId = '';
  let orderId = '';
  let proofId = '';
  let deliverableSha256 = '';

  function mockSessionAs(userId: string | null) {
    return vi.spyOn(auth.api, 'getSession').mockResolvedValue(
      userId
        ? ({
            session: { id: `sess-${userId}` },
            user: { id: userId },
          } as unknown as Awaited<ReturnType<typeof auth.api.getSession>>)
        : null
    );
  }

  beforeAll(async () => {
    const keyPair = generateEd25519KeyPair();
    process.env.STUDANCE_MASTER_KEY = randomBytes(32).toString('hex');
    process.env.STUDANCE_STORAGE_DIR = tmpStorage;
    process.env.STUDANCE_ED25519_PRIVATE_KEY = keyPair.privateKeyPem;

    // Pastikan hanya keyId uji yang aktif untuk durasi test ini
    await db.signingKeyRecord.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
    await db.signingKeyRecord.create({
      data: {
        keyId: signingKeyId,
        publicKeyPem: keyPair.publicKeyPem,
        isActive: true,
        isRevoked: false,
      },
    });

    const client = await db.user.create({
      data: {
        name: `Client Ord ${runId}`,
        email: `client-ord-${runId}@studance.test`,
        role: 'USER',
        wallet: { create: { activeBalanceIdr: 1_000_000 } },
      },
    });
    const provider = await db.user.create({
      data: {
        name: `Provider Ord ${runId}`,
        email: `provider-ord-${runId}@studance.test`,
        role: 'USER',
        studentStatus: 'VERIFIED',
        campusDomain: 'universitaspertamina.ac.id',
        wallet: { create: { activeBalanceIdr: 0 } },
      },
    });
    const stranger = await db.user.create({
      data: {
        name: `Stranger Ord ${runId}`,
        email: `stranger-ord-${runId}@studance.test`,
        role: 'USER',
      },
    });

    const service = await db.service.create({
      data: {
        providerId: provider.id,
        title: `Jasa Uji Ed25519 ${runId}`,
        slug: `jasa-uji-ed25519-${runId}`,
        category: 'UI/UX Design',
        description: 'Layanan desain untuk pengujian checkout hingga tanda tangan Ed25519.',
        status: 'ACTIVE',
        packages: {
          create: {
            tier: 'BASIC',
            name: 'Basic',
            description: 'Paket dasar untuk uji integrasi pesanan.',
            priceIdr: 400_000,
            deliveryDays: 3,
            maxRevisions: 2,
          },
        },
      },
      include: { packages: true },
    });

    clientId = client.id;
    providerId = provider.id;
    strangerId = stranger.id;
    serviceId = service.id;
    packageId = service.packages[0].id;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    const userIds = [clientId, providerId, strangerId];
    await db.completionProof.deleteMany({ where: { keyId: signingKeyId } });
    await db.walletTransaction.deleteMany({ where: { actorUserId: { in: userIds } } });
    await db.order.deleteMany({ where: { id: orderId } });
    await db.fileAsset.deleteMany({ where: { ownerId: { in: userIds } } });
    await db.service.deleteMany({ where: { id: serviceId } });
    await db.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
    await db.signingKeyRecord.deleteMany({ where: { keyId: signingKeyId } });

    // Pulihkan kunci seed dev bila tersedia
    await db.signingKeyRecord.updateMany({
      where: { keyId: 'studance-ed25519-dev-202612' },
      data: { isActive: true },
    });

    fs.rmSync(tmpStorage, { recursive: true, force: true });
    if (prevMasterKey === undefined) delete process.env.STUDANCE_MASTER_KEY;
    else process.env.STUDANCE_MASTER_KEY = prevMasterKey;
    if (prevStorageDir === undefined) delete process.env.STUDANCE_STORAGE_DIR;
    else process.env.STUDANCE_STORAGE_DIR = prevStorageDir;
    if (prevPrivKey === undefined) delete process.env.STUDANCE_ED25519_PRIVATE_KEY;
    else process.env.STUDANCE_ED25519_PRIVATE_KEY = prevPrivKey;
  });

  it('[ORD-POS-01] checkout -> deliverables (SHA-256) -> ACC klien -> Ed25519 valid', async () => {
    const spyClient = mockSessionAs(clientId);
    const order = await createOrder(
      { orderType: 'SERVICE', serviceId, servicePackageId: packageId },
      new Headers()
    );
    orderId = order.id;
    expect(order.status).toBe('PAID_HELD');
    spyClient.mockRestore();

    const spyProvider = mockSessionAs(providerId);
    const delivered = await uploadDeliverables(
      orderId,
      {
        fileName: 'hasil-desain.png',
        fileBuffer: PNG_MAGIC,
        deliverableNote: 'File final sudah dikirim sesuai ruang lingkup.',
      },
      new Headers()
    );
    expect(delivered.status).toBe('DELIVERED');
    expect(delivered.deliverableSha256).toMatch(/^[a-f0-9]{64}$/);
    deliverableSha256 = delivered.deliverableSha256!;
    spyProvider.mockRestore();

    // Uji negatif sebelum ACC dilakukan: non-klien ditolak
    const spyStranger = mockSessionAs(strangerId);
    await expect(approveOrderAcc(orderId, new Headers())).rejects.toMatchObject({
      status: 403,
    });
    spyStranger.mockRestore();

    // ACC oleh klien pemilik pesanan
    const spyClientAcc = mockSessionAs(clientId);
    const accResult = await approveOrderAcc(orderId, new Headers());
    expect(accResult.order.status).toBe('COMPLETED_ACC');
    expect(accResult.completionProof.keyId).toBe(signingKeyId);
    proofId = accResult.completionProof.id;
    spyClientAcc.mockRestore();

    // Pastikan saldo berpindah ke penyedia
    const providerWallet = await db.wallet.findUniqueOrThrow({ where: { userId: providerId } });
    expect(providerWallet.activeBalanceIdr).toBe(400_000);

    // Verifikasi bukti Ed25519 positif
    const verified = await verifyPortfolioProof({ proofId, deliverableSha256 });
    expect(verified.valid).toBe(true);
    expect(verified.keyRevoked).toBe(false);
  });

  it('[ED25519-NEG-01] verifikasi gagal bila deliverableSha256 diubah', async () => {
    const tamperedSha = 'f'.repeat(64);
    const res = await verifyPortfolioProof({ proofId, deliverableSha256: tamperedSha });
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('DELIVERABLE_HASH_MISMATCH');
  });

  it('[ED25519-NEG-02] verifikasi gagal bila signature dirusak', async () => {
    const original = await db.completionProof.findUniqueOrThrow({ where: { id: proofId } });
    const badSig = Buffer.from(original.signature, 'base64');
    badSig[0] ^= 0xff;

    await db.completionProof.update({
      where: { id: proofId },
      data: { signature: badSig.toString('base64') },
    });

    const res = await verifyPortfolioProof({ proofId });
    expect(res.valid).toBe(false);

    // Pulihkan signature asli
    await db.completionProof.update({
      where: { id: proofId },
      data: { signature: original.signature },
    });
  });

  it('[ED25519-NEG-03] verifikasi fail-closed bila keyId dicabut (isRevoked = true)', async () => {
    await db.signingKeyRecord.update({
      where: { keyId: signingKeyId },
      data: { isRevoked: true, revokedAt: new Date(), revokedReason: 'Simulasi uji cabut kunci' },
    });

    const res = await verifyPortfolioProof({ proofId });
    expect(res.valid).toBe(false);
    expect(res.keyRevoked).toBe(true);
    expect(res.reason).toBe('KEY_REVOKED');
  });

  it('[ED25519-NEG-04] verifikasi gagal bila canonicalPayload diubah (tampering nominal)', async () => {
    // Pulihkan status kunci sementara untuk memastikan penolakan disebabkan payload tampering
    await db.signingKeyRecord.update({
      where: { keyId: signingKeyId },
      data: { isRevoked: false, status: 'ACTIVE' },
    });

    const original = await db.completionProof.findUniqueOrThrow({ where: { id: proofId } });
    const parsed = JSON.parse(original.canonicalPayload) as Record<string, unknown>;
    parsed.amountIdr = 99_999_999;

    await db.completionProof.update({
      where: { id: proofId },
      data: { canonicalPayload: JSON.stringify(parsed) },
    });

    const res = await verifyPortfolioProof({ proofId });
    expect(res.valid).toBe(false);
    expect(res.auditStatus).toBe('RUSAK');

    // Pulihkan payload asli
    await db.completionProof.update({
      where: { id: proofId },
      data: { canonicalPayload: original.canonicalPayload },
    });
  });
});
