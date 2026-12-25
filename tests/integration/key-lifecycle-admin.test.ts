import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const tmpKeysDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studance-k3-int-keys-'));

vi.mock('server-only', () => ({}));

// Arahkan penyimpanan kunci Ed25519 uji ke os.tmpdir() tanpa mengubah kode produksi
vi.mock('@/lib/crypto/key-lifecycle', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/crypto/key-lifecycle')>();
  return {
    ...actual,
    generateManagedEd25519KeyPair: (kid: string, keysDir?: string) =>
      actual.generateManagedEd25519KeyPair(kid, keysDir ?? tmpKeysDir),
    loadManagedPrivateKey: (kid: string, keysDir?: string) =>
      actual.loadManagedPrivateKey(kid, keysDir ?? tmpKeysDir),
  };
});

import { db } from '@/lib/db';
import { auth } from '@/lib/auth/index';
import {
  computePublicKeyFingerprint,
  generateManagedEd25519KeyPair,
} from '@/lib/crypto/key-lifecycle';
import { generateEd25519KeyPair, signCompletionProof } from '@/lib/crypto/signature';
import { revokeSigningKey, rotateSigningKey } from '@/lib/dal/admin';
import { approveOrderAcc, createOrder, uploadDeliverables } from '@/lib/dal/pesanan';
import { verifyPortfolioProof } from '@/lib/dal/portofolio';
import { GET as getPublicKeysRoute } from '@/app/api/v1/portofolio/keys/route';

const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Integrasi Bagian B: Siklus Hidup Kunci Ed25519 & Registri Publik', () => {
  const runId = randomUUID().slice(0, 8);
  const tmpStorage = fs.mkdtempSync(path.join(os.tmpdir(), 'studance-k3-deliv-'));
  const prevMasterKey = process.env.STUDANCE_MASTER_KEY;
  const prevStorageDir = process.env.STUDANCE_STORAGE_DIR;

  const initialKid = `studance-ed25519-k3-${runId}`;
  const createdKeyIds: string[] = [initialKid];
  const createdOrderIds: string[] = [];

  let adminId = '';
  let clientId = '';
  let providerId = '';
  let serviceId = '';
  let packageId = '';
  let rotatedKid = '';
  let proof1Id = '';
  let proof2Id = '';
  let proof2SignedAt = new Date();
  let forgedProofId = '';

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

  async function completeOrderFlow(): Promise<{
    orderId: string;
    proofId: string;
    keyId: string;
    signedAt: Date;
    deliverableSha256: string;
  }> {
    const spyClient = mockSessionAs(clientId);
    const order = await createOrder(
      { orderType: 'SERVICE', serviceId, servicePackageId: packageId },
      new Headers()
    );
    createdOrderIds.push(order.id);
    spyClient.mockRestore();

    const spyProvider = mockSessionAs(providerId);
    const delivered = await uploadDeliverables(
      order.id,
      {
        fileName: 'deliverable-k3.png',
        fileBuffer: PNG_MAGIC,
        deliverableNote: 'Hasil kerja final untuk pengujian siklus hidup kunci Ed25519.',
      },
      new Headers()
    );
    spyProvider.mockRestore();

    const spyAcc = mockSessionAs(clientId);
    const accResult = await approveOrderAcc(order.id, new Headers());
    spyAcc.mockRestore();

    return {
      orderId: order.id,
      proofId: accResult.completionProof.id,
      keyId: accResult.completionProof.keyId,
      signedAt: accResult.completionProof.signedAt,
      deliverableSha256: delivered.deliverableSha256!,
    };
  }

  beforeAll(async () => {
    process.env.STUDANCE_MASTER_KEY = randomBytes(32).toString('hex');
    process.env.STUDANCE_STORAGE_DIR = tmpStorage;

    // Nonaktifkan kunci seed sementara agar pengujian memakai initialKid yang terisolasi
    await db.signingKeyRecord.updateMany({
      where: { status: 'ACTIVE' },
      data: { status: 'DEACTIVATED', isActive: false },
    });

    const initialKey = generateManagedEd25519KeyPair(initialKid, tmpKeysDir);
    await db.signingKeyRecord.create({
      data: {
        keyId: initialKey.kid,
        publicKeyPem: initialKey.publicKeyPem,
        status: 'ACTIVE',
        fingerprintSha256: initialKey.fingerprintSha256,
        isActive: true,
        isRevoked: false,
      },
    });

    const [admin, client, provider] = await Promise.all([
      db.user.create({
        data: {
          name: `Admin K3 ${runId}`,
          email: `admin-k3-${runId}@studance.test`,
          role: 'ADMIN',
        },
      }),
      db.user.create({
        data: {
          name: `Client K3 ${runId}`,
          email: `client-k3-${runId}@studance.test`,
          role: 'USER',
          wallet: { create: { activeBalanceIdr: 5_000_000 } },
        },
      }),
      db.user.create({
        data: {
          name: `Provider K3 ${runId}`,
          email: `provider-k3-${runId}@studance.test`,
          role: 'USER',
          studentStatus: 'VERIFIED',
          campusDomain: 'universitaspertamina.ac.id',
          wallet: { create: { activeBalanceIdr: 0 } },
        },
      }),
    ]);

    const service = await db.service.create({
      data: {
        providerId: provider.id,
        title: `Jasa Uji Lifecycle ${runId}`,
        slug: `jasa-uji-lifecycle-${runId}`,
        category: 'Web Development',
        description: 'Jasa sintetis untuk uji rotasi dan pencabutan kunci Ed25519.',
        status: 'ACTIVE',
        packages: {
          create: {
            tier: 'BASIC',
            name: 'Basic',
            description: 'Paket uji siklus hidup kunci.',
            priceIdr: 300_000,
            deliveryDays: 2,
            maxRevisions: 1,
          },
        },
      },
      include: { packages: true },
    });

    adminId = admin.id;
    clientId = client.id;
    providerId = provider.id;
    serviceId = service.id;
    packageId = service.packages[0].id;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    const userIds = [adminId, clientId, providerId].filter(Boolean);

    await db.completionProof.deleteMany({
      where: {
        OR: [
          { keyId: { in: createdKeyIds } },
          ...(forgedProofId ? [{ id: forgedProofId }] : []),
        ],
      },
    });
    await db.walletTransaction.deleteMany({ where: { actorUserId: { in: userIds } } });
    if (createdOrderIds.length > 0) {
      await db.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    }
    await db.fileAsset.deleteMany({ where: { ownerId: { in: userIds } } });
    if (serviceId) {
      await db.service.deleteMany({ where: { id: serviceId } });
    }
    await db.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
    await db.signingKeyRecord.deleteMany({ where: { keyId: { in: createdKeyIds } } });

    // Pulihkan status ACTIVE kunci seed dev bila tersedia
    await db.signingKeyRecord.updateMany({
      where: { keyId: 'studance-ed25519-dev-202612' },
      data: { status: 'ACTIVE', isActive: true, deactivatedAt: null },
    });

    fs.rmSync(tmpKeysDir, { recursive: true, force: true });
    fs.rmSync(tmpStorage, { recursive: true, force: true });
    if (prevMasterKey === undefined) delete process.env.STUDANCE_MASTER_KEY;
    else process.env.STUDANCE_MASTER_KEY = prevMasterKey;
    if (prevStorageDir === undefined) delete process.env.STUDANCE_STORAGE_DIR;
    else process.env.STUDANCE_STORAGE_DIR = prevStorageDir;
  });

  it('[B-POS-01] rotasi kunci: bukti lama tetap SAH (DEACTIVATED), bukti baru memakai kid baru (ACTIVE)', async () => {
    // Bukti 1 memakai initialKid (ACTIVE)
    const flow1 = await completeOrderFlow();
    proof1Id = flow1.proofId;
    expect(flow1.keyId).toBe(initialKid);

    // Admin melakukan rotasi kunci
    const spyAdmin = mockSessionAs(adminId);
    const rotated = await rotateSigningKey(new Headers(), {
      reason: 'Rotasi rutin triwulanan pengujian K-3',
    });
    spyAdmin.mockRestore();

    rotatedKid = rotated.keyId;
    createdKeyIds.push(rotatedKid);
    expect(rotated.status).toBe('ACTIVE');
    expect(rotatedKid).not.toBe(initialKid);

    // Kunci lama otomatis DEACTIVATED
    const oldKey = await db.signingKeyRecord.findUniqueOrThrow({
      where: { keyId: initialKid },
    });
    expect(oldKey.status).toBe('DEACTIVATED');
    expect(oldKey.deactivatedAt).not.toBeNull();

    // Bukti 1 tetap SAH walaupun kunci lamanya sudah DEACTIVATED
    const verify1 = await verifyPortfolioProof({ proofId: proof1Id });
    expect(verify1.valid).toBe(true);
    expect(verify1.auditStatus).toBe('SAH');
    expect(verify1.keyStatus).toBe('DEACTIVATED');

    // Bukti 2 otomatis ditandatangani memakai kid baru (ACTIVE)
    const flow2 = await completeOrderFlow();
    proof2Id = flow2.proofId;
    proof2SignedAt = flow2.signedAt;
    expect(flow2.keyId).toBe(rotatedKid);

    const verify2 = await verifyPortfolioProof({
      proofId: proof2Id,
      deliverableSha256: flow2.deliverableSha256,
    });
    expect(verify2.valid).toBe(true);
    expect(verify2.auditStatus).toBe('SAH');
    expect(verify2.keyStatus).toBe('ACTIVE');
  });

  it('[B-POS-02] pencabutan berbasis revokedSince membedakan SAH_SEBELUM_CABUT vs MENCURIGAKAN', async () => {
    // Atur bukti 1 pada t1 (1 jam lalu) dan bukti 2 pada t2 (sekarang) untuk skenario kebocoran
    const t1 = new Date(proof2SignedAt.getTime() - 60 * 60 * 1000);
    const cutoff = new Date(proof2SignedAt.getTime() - 30 * 60 * 1000);

    // Pindahkan proof1 ke rotatedKid pada t1 (sebelum cutoff) agar menguji kedua kasus pada kunci yang sama
    const flowBefore = await completeOrderFlow();
    const proofBeforeId = flowBefore.proofId;
    await db.completionProof.update({
      where: { id: proofBeforeId },
      data: { signedAt: t1 },
    });

    const spyAdmin = mockSessionAs(adminId);
    const revoked = await revokeSigningKey(new Headers(), {
      kid: rotatedKid,
      revokedSince: cutoff.toISOString(),
      reason: 'Simulasi insiden kebocoran kunci staging K-3',
    });
    spyAdmin.mockRestore();

    expect(revoked.status).toBe('REVOKED');
    expect(revoked.isRevoked).toBe(true);

    // Bukti pada t1 < revokedSince -> SAH_SEBELUM_CABUT
    const resBefore = await verifyPortfolioProof({ proofId: proofBeforeId });
    expect(resBefore.valid).toBe(true);
    expect(resBefore.auditStatus).toBe('SAH_SEBELUM_CABUT');
    expect(resBefore.keyStatus).toBe('REVOKED');

    // Bukti pada t2 >= revokedSince -> MENCURIGAKAN (fail-closed)
    const resAfter = await verifyPortfolioProof({ proofId: proof2Id });
    expect(resAfter.valid).toBe(false);
    expect(resAfter.auditStatus).toBe('MENCURIGAKAN');
    expect(resAfter.keyStatus).toBe('REVOKED');
  });

  it('[B-POS-03] registri publik GET /api/v1/portofolio/keys tanpa sesi mengembalikan metadata bersih tanpa PRIVATE KEY', async () => {
    const req = new NextRequest('http://localhost/api/v1/portofolio/keys', {
      method: 'GET',
      headers: { 'x-forwarded-for': '203.0.113.55' },
    });
    const res = await getPublicKeysRoute(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('max-age=60');

    const rawText = await res.text();
    expect(rawText).not.toContain('PRIVATE KEY');

    const json = JSON.parse(rawText) as {
      data: {
        issuer: string;
        keys: Array<{
          kid: string;
          status: string;
          fingerprintSha256: string;
          publicKeyPem: string;
        }>;
      };
    };

    expect(json.data.issuer).toBe('Studance Platform');
    const oldEntry = json.data.keys.find((k) => k.kid === initialKid);
    const revokedEntry = json.data.keys.find((k) => k.kid === rotatedKid);

    expect(oldEntry?.status).toBe('DEACTIVATED');
    expect(oldEntry?.fingerprintSha256).toBe(
      computePublicKeyFingerprint(oldEntry!.publicKeyPem)
    );
    expect(revokedEntry?.status).toBe('REVOKED');
    expect(revokedEntry?.fingerprintSha256).toBe(
      computePublicKeyFingerprint(revokedEntry!.publicKeyPem)
    );
  });

  it('[B-NEG-01] pengguna USER biasa ditolak 403 saat memanggil rotateSigningKey dan revokeSigningKey', async () => {
    const spyUser = mockSessionAs(clientId);
    await expect(
      rotateSigningKey(new Headers(), { reason: 'Percobaan tanpa hak admin' })
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      revokeSigningKey(new Headers(), {
        kid: initialKid,
        revokedSince: new Date().toISOString(),
        reason: 'Percobaan pencabutan tanpa hak admin',
      })
    ).rejects.toMatchObject({ status: 403 });
    spyUser.mockRestore();
  });

  it('[B-NEG-02] pencabutan kid tidak dikenal ditolak 404 dan duplikasi pencabutan ditolak 409', async () => {
    const spyAdmin = mockSessionAs(adminId);
    await expect(
      revokeSigningKey(new Headers(), {
        kid: 'kid-tidak-pernah-ada',
        revokedSince: new Date().toISOString(),
        reason: 'Pengujian validasi kunci tidak ditemukan',
      })
    ).rejects.toMatchObject({ status: 404 });

    await expect(
      revokeSigningKey(new Headers(), {
        kid: rotatedKid,
        revokedSince: new Date().toISOString(),
        reason: 'Pengujian penolakan duplikasi pencabutan kunci',
      })
    ).rejects.toMatchObject({ status: 409 });
    spyAdmin.mockRestore();
  });

  it('[B-NEG-03] verifikasi dengan tanda tangan palsu dari pasangan kunci berbeda ditolak fail-closed (RUSAK)', async () => {
    const fakeKeyPair = generateEd25519KeyPair();
    const fakeDeliverableSha = 'a'.repeat(64);
    const spyClient = mockSessionAs(clientId);
    const order = await createOrder(
      { orderType: 'SERVICE', serviceId, servicePackageId: packageId },
      new Headers()
    );
    createdOrderIds.push(order.id);
    spyClient.mockRestore();

    const forgedSigned = signCompletionProof(
      {
        orderId: order.id,
        orderType: 'SERVICE',
        clientId,
        providerId,
        amountIdr: 300_000,
        approvedAt: new Date().toISOString(),
        deliverableSha256: fakeDeliverableSha,
      },
      fakeKeyPair.privateKeyPem,
      initialKid
    );

    const forgedRecord = await db.completionProof.create({
      data: {
        orderId: order.id,
        clientId,
        providerId,
        keyId: initialKid,
        canonicalPayload: forgedSigned.canonicalPayload,
        deliverableSha256: forgedSigned.deliverableSha256,
        signature: forgedSigned.signature,
      },
    });
    forgedProofId = forgedRecord.id;

    const res = await verifyPortfolioProof({ proofId: forgedProofId });
    expect(res.valid).toBe(false);
    expect(res.auditStatus).toBe('RUSAK');
  });
});
