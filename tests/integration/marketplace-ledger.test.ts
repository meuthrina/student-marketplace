import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { db } from '@/lib/db';
import { auth } from '@/lib/auth/index';
import { createRequestScope, createService } from '@/lib/dal/jasa';
import { cancelProject, createProject } from '@/lib/dal/proyek';
import { getDecryptedProposalById, submitProposal } from '@/lib/dal/proposal';
import { withdrawActiveBalance } from '@/lib/ledger';

describe('Integrasi: Katalog Jasa, Proyek CAMPUS_ONLY, Proposal Vault & Ledger', () => {
  const runId = randomUUID().slice(0, 8);
  const prevMasterKey = process.env.STUDANCE_MASTER_KEY;

  let clientId = '';
  let studentUpId = '';
  let studentOtherCampusId = '';
  let serviceId = '';
  let projectId = '';
  let proposalId = '';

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
    process.env.STUDANCE_MASTER_KEY = randomBytes(32).toString('hex');

    const client = await db.user.create({
      data: {
        name: `Client Uji ${runId}`,
        email: `client-ledger-${runId}@studance.test`,
        role: 'USER',
        wallet: {
          create: {
            activeBalanceIdr: 2_000_000,
            heldBalanceIdr: 0,
            refundBalanceIdr: 0,
          },
        },
      },
    });
    const studentUp = await db.user.create({
      data: {
        name: `Mhs UP ${runId}`,
        email: `mhs-up-${runId}@studance.test`,
        role: 'USER',
        studentStatus: 'VERIFIED',
        campusDomain: 'universitaspertamina.ac.id',
        campusName: 'Universitas Pertamina',
        wallet: { create: { activeBalanceIdr: 100_000 } },
      },
    });
    const studentOther = await db.user.create({
      data: {
        name: `Mhs Lain ${runId}`,
        email: `mhs-other-${runId}@studance.test`,
        role: 'USER',
        studentStatus: 'VERIFIED',
        campusDomain: 'kampuslain.ac.id',
        campusName: 'Kampus Lain',
      },
    });

    clientId = client.id;
    studentUpId = studentUp.id;
    studentOtherCampusId = studentOther.id;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    const userIds = [clientId, studentUpId, studentOtherCampusId];
    await db.chatMessage.deleteMany({ where: { senderId: { in: userIds } } });
    await db.chatThread.deleteMany({
      where: { OR: [{ clientId: { in: userIds } }, { providerId: { in: userIds } }] },
    });
    await db.walletTransaction.deleteMany({ where: { actorUserId: { in: userIds } } });
    await db.proposal.deleteMany({ where: { studentId: { in: userIds } } });
    await db.project.deleteMany({ where: { clientId: { in: userIds } } });
    await db.service.deleteMany({ where: { providerId: { in: userIds } } });
    await db.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });

    if (prevMasterKey === undefined) delete process.env.STUDANCE_MASTER_KEY;
    else process.env.STUDANCE_MASTER_KEY = prevMasterKey;
  });

  it('[JASA-POS-01] buat jasa + paket dan buka utas Request Scope (>= 20 karakter)', async () => {
    const spyProvider = mockSessionAs(studentUpId);
    const service = await createService(
      {
        title: `Layanan Desain Uji ${runId}`,
        category: 'UI/UX Design',
        description: 'Deskripsi lengkap layanan desain antarmuka untuk pengujian integrasi.',
        packages: [
          {
            tier: 'BASIC',
            name: 'Basic',
            description: 'Satu halaman desain antarmuka Figma responsif.',
            priceIdr: 250_000,
            deliveryDays: 3,
            maxRevisions: 2,
          },
        ],
      },
      new Headers()
    );
    serviceId = service.id;
    spyProvider.mockRestore();

    const spyClient = mockSessionAs(clientId);
    const thread = await createRequestScope(
      serviceId,
      {
        servicePackageId: service.packages[0].id,
        requestScopeText: 'Saya membutuhkan desain landing page untuk katalog produk UMKM lokal.',
      },
      new Headers()
    );
    expect(thread.threadId).toBeTruthy();
    spyClient.mockRestore();
  });

  it('[JASA-NEG-01] requestScopeText < 20 karakter ditolak Zod (422)', async () => {
    const spyClient = mockSessionAs(clientId);
    await expect(
      createRequestScope(serviceId, { requestScopeText: 'Terlalu pendek' }, new Headers())
    ).rejects.toThrow();
    spyClient.mockRestore();
  });

  it('[PROY-POS-01] buat proyek CAMPUS_ONLY menahan deposit & menerima proposal kampus cocok', async () => {
    const spyClient = mockSessionAs(clientId);
    const project = await createProject(
      {
        title: `Proyek Lab UP ${runId}`,
        category: 'Web Development',
        description: 'Pengembangan sistem inventaris laboratorium khusus mahasiswa internal.',
        budgetIdr: 1_000_000,
        deadlineAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        visibility: 'CAMPUS_ONLY',
        targetCampusDomain: 'universitaspertamina.ac.id',
      },
      new Headers()
    );
    projectId = project.id;
    spyClient.mockRestore();

    const walletAfterHold = await db.wallet.findUniqueOrThrow({ where: { userId: clientId } });
    expect(walletAfterHold.activeBalanceIdr).toBe(1_000_000);
    expect(walletAfterHold.heldBalanceIdr).toBe(1_000_000);

    const spyUp = mockSessionAs(studentUpId);
    const submitted = await submitProposal(
      projectId,
      {
        bidAmountIdr: 900_000,
        durationDays: 10,
        strategyPitch:
          'Saya mahasiswa Ilmu Komputer UP yang akan membangun proyek ini dengan Next.js dan Prisma.',
      },
      new Headers()
    );
    proposalId = submitted.proposalId;
    expect(submitted.status).toBe('SUBMITTED');
    spyUp.mockRestore();
  });

  it('[PROY-NEG-01] mahasiswa dari domain kampus berbeda ditolak melamar CAMPUS_ONLY (403)', async () => {
    const spyOther = mockSessionAs(studentOtherCampusId);
    await expect(
      submitProposal(
        projectId,
        {
          bidAmountIdr: 850_000,
          durationDays: 8,
          strategyPitch:
            'Saya tertarik mengerjakan proyek ini walaupun berasal dari domain kampus berbeda.',
        },
        new Headers()
      )
    ).rejects.toMatchObject({ status: 403, code: 'CAMPUS_SCOPE_MISMATCH' });
    spyOther.mockRestore();
  });

  it('[PROY-NEG-02] dekripsi proposal oleh non-pemilik/non-pelamar ditolak (403)', async () => {
    const spyOther = mockSessionAs(studentOtherCampusId);
    await expect(getDecryptedProposalById(proposalId, new Headers())).rejects.toMatchObject({
      status: 403,
    });
    spyOther.mockRestore();
  });

  it('[PROY-POS-02] batal proyek memicu refundProjectDeposit ke refundBalanceIdr', async () => {
    const spyClient = mockSessionAs(clientId);
    const cancelled = await cancelProject(projectId, new Headers());
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.depositStatus).toBe('REFUNDED');

    const wallet = await db.wallet.findUniqueOrThrow({ where: { userId: clientId } });
    expect(wallet.heldBalanceIdr).toBe(0);
    expect(wallet.refundBalanceIdr).toBe(1_000_000);
    spyClient.mockRestore();
  });

  it('[LEDGER-NEG-01] withdraw melebihi activeBalanceIdr ditolak (409) tanpa mengubah saldo', async () => {
    await expect(
      withdrawActiveBalance({
        userId: studentUpId,
        amountIdr: 500_000,
        destinationNote: 'Bank Uji 123',
        actorUserId: studentUpId,
      })
    ).rejects.toMatchObject({ status: 409, code: 'INSUFFICIENT_BALANCE' });

    const wallet = await db.wallet.findUniqueOrThrow({ where: { userId: studentUpId } });
    expect(wallet.activeBalanceIdr).toBe(100_000);
  });

  it('[LEDGER-NEG-02] withdraw nominal <= 0 ditolak (422) tanpa mengubah saldo', async () => {
    await expect(
      withdrawActiveBalance({
        userId: studentUpId,
        amountIdr: 0,
        destinationNote: 'Bank Uji 123',
        actorUserId: studentUpId,
      })
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_AMOUNT_IDR' });

    const wallet = await db.wallet.findUniqueOrThrow({ where: { userId: studentUpId } });
    expect(wallet.activeBalanceIdr).toBe(100_000);
  });
});
