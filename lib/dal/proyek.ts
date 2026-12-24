/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk modul Papan Proyek (Projects):
 * mengelola daftar & detail proyek, dekripsi proposal terenkripsi khusus bagi pemilik
 * proyek atau Admin, pembuatan proyek disertai penahanan deposit escrow secara atomik,
 * serta pembaruan dan pembatalan proyek dengan pengembalian dana (refund) otomatis.
 */

// Memastikan kueri database, ledger keuangan, dan dekripsi hanya dijalankan di sisi server
import 'server-only';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth/guards';
import type { Prisma } from '@/generated/prisma/client';
import {
  createProjectSchema,
  listProjectQuerySchema,
  updateProjectSchema,
  type CreateProjectInput,
  type ListProjectQuery,
  type UpdateProjectInput,
} from '@/lib/validations/proyek';
import { holdProjectDeposit, refundProjectDeposit } from '@/lib/ledger';
import { buildProposalAad, openData } from '@/lib/crypto/symmetric';
import { DalError } from './errors';

// Mengambil daftar proyek aktif di papan proyek dengan filter kata kunci, kategori, visibilitas, & paginasi
export async function listProjects(rawQuery: Partial<ListProjectQuery> = {}) {
  const query = listProjectQuerySchema.parse(rawQuery);
  const { q, kategori, visibilitas, page, limit } = query;

  // Sembunyikan proyek yang diturunkan Admin (TAKEDOWN) atau dibatalkan (CANCELLED)
  const where: Prisma.ProjectWhereInput = {
    status: { notIn: ['TAKEDOWN', 'CANCELLED'] },
    ...(kategori ? { category: { equals: kategori, mode: 'insensitive' } } : {}),
    ...(visibilitas ? { visibility: visibilitas } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  // Jalankan kueri daftar proyek dan hitung total item secara paralel
  const skip = (page - 1) * limit;
  const [items, totalItems] = await Promise.all([
    db.project.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { proposals: true } },
      },
    }),
    db.project.count({ where }),
  ]);

  return {
    data: items.map((proj) => ({
      id: proj.id,
      title: proj.title,
      category: proj.category,
      budgetIdr: proj.budgetIdr,
      deadlineAt: proj.deadlineAt,
      visibility: proj.visibility,
      targetCampusDomain: proj.targetCampusDomain,
      status: proj.status,
      depositStatus: proj.depositStatus,
      clientName: proj.client.name,
      proposalCount: proj._count.proposals,
      createdAt: proj.createdAt,
    })),
    meta: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  };
}

// Mengambil detail satu proyek; jika pengakses adalah pemilik proyek atau ADMIN, dekripsi seluruh proposal masuk
export async function getProjectById(projectId: string, requestHeaders?: Headers) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      client: { select: { id: true, name: true } },
      _count: { select: { proposals: true } },
    },
  });

  if (!project) {
    throw new DalError(404, 'PROJECT_NOT_FOUND', 'Proyek tidak ditemukan.');
  }

  // Dekripsi proposal HANYA untuk pemilik proyek atau ADMIN (pengunjung publik tetap bisa melihat detail proyek)
  let viewer: { userId: string; role: string } | null = null;
  if (requestHeaders) {
    try {
      const session = await requireSession(requestHeaders);
      viewer = { userId: session.userId, role: session.role };
    } catch {
      viewer = null;
    }
  }

  const canViewProposals =
    viewer !== null &&
    (viewer.userId === project.clientId || viewer.role === 'ADMIN');

  let proposals: Array<{
    id: string;
    studentId: string;
    studentName: string;
    studentCampus: string | null;
    status: string;
    keyVersion: string;
    createdAt: Date;
    attachmentFileId: string | null;
    decrypted: {
      bidAmountIdr: number;
      durationDays: number;
      strategyPitch: string;
    } | null;
  }> = [];

  // Jika pengakses berhak, ambil seluruh proposal terenkripsi dan buka (dekripsi) dengan AES-256-GCM + AAD
  if (canViewProposals) {
    const rawProposals = await db.proposal.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          select: { id: true, name: true, campusName: true },
        },
      },
    });

    proposals = rawProposals.map((prop) => {
      let decrypted: {
        bidAmountIdr: number;
        durationDays: number;
        strategyPitch: string;
      } | null = null;
      try {
        // Bangun AAD pengikat (projectId + studentId) lalu dekripsi paket ciphertext dari database
        const aad = buildProposalAad(project.id, prop.studentId);
        const plaintext = openData(
          {
            ciphertext: prop.ciphertext,
            nonce: prop.nonce,
            authTag: prop.authTag,
            keyVersion: prop.keyVersion,
          },
          'proposal-encryption',
          aad
        );
        const parsed = JSON.parse(plaintext.toString('utf-8')) as {
          nominalPenawaran: number;
          durasiHari: number;
          pesanProposal: string;
        };
        decrypted = {
          bidAmountIdr: parsed.nominalPenawaran,
          durationDays: parsed.durasiHari,
          strategyPitch: parsed.pesanProposal,
        };
      } catch {
        decrypted = null;
      }

      return {
        id: prop.id,
        studentId: prop.studentId,
        studentName: prop.student.name,
        studentCampus: prop.student.campusName,
        status: prop.status,
        keyVersion: prop.keyVersion,
        createdAt: prop.createdAt,
        attachmentFileId: prop.attachmentFileId,
        decrypted,
      };
    });
  }

  return {
    id: project.id,
    clientId: project.clientId,
    clientName: project.client.name,
    title: project.title,
    category: project.category,
    description: project.description,
    budgetIdr: project.budgetIdr,
    deadlineAt: project.deadlineAt,
    visibility: project.visibility,
    targetCampusDomain: project.targetCampusDomain,
    status: project.status,
    depositAmountIdr: project.depositAmountIdr,
    depositStatus: project.depositStatus,
    proposalCount: project._count.proposals,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    ...(canViewProposals ? { proposals } : {}),
  };
}

// Membuat proyek baru sekaligus menahan saldo deposit klien di escrow secara atomik
export async function createProject(
  rawInput: CreateProjectInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = createProjectSchema.parse(rawInput);

  // Gunakan transaksi database agar pembuatan proyek dan pemotongan saldo deposit selalu sinkron
  return db.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        clientId: session.userId,
        title: input.title,
        category: input.category,
        description: input.description,
        budgetIdr: input.budgetIdr,
        deadlineAt: input.deadlineAt,
        visibility: input.visibility,
        targetCampusDomain:
          input.visibility === 'CAMPUS_ONLY' ? input.targetCampusDomain ?? null : null,
        status: 'OPEN',
        depositAmountIdr: input.budgetIdr,
        depositStatus: 'HELD',
      },
    });

    // Pindahkan dana anggaran dari activeBalanceIdr ke heldBalanceIdr klien
    await holdProjectDeposit(tx, {
      clientId: session.userId,
      projectId: project.id,
      amountIdr: input.budgetIdr,
      actorUserId: session.userId,
    });

    return project;
  });
}

// Memperbarui judul, deskripsi, atau tenggat proyek (hanya pemilik proyek/Admin saat status masih OPEN)
export async function updateProject(
  projectId: string,
  rawInput: UpdateProjectInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = updateProjectSchema.parse(rawInput);

  const existing = await db.project.findUnique({ where: { id: projectId } });
  if (!existing) {
    throw new DalError(404, 'PROJECT_NOT_FOUND', 'Proyek tidak ditemukan.');
  }
  // Cek kepemilikan (Anti-IDOR)
  if (existing.clientId !== session.userId && session.role !== 'ADMIN') {
    throw new DalError(403, 'FORBIDDEN', 'Anda tidak berhak mengubah proyek ini.');
  }
  if (existing.status !== 'OPEN') {
    throw new DalError(
      409,
      'PROJECT_NOT_EDITABLE',
      'Hanya proyek berstatus OPEN yang dapat diperbarui.'
    );
  }

  return db.project.update({
    where: { id: projectId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.deadlineAt !== undefined ? { deadlineAt: input.deadlineAt } : {}),
    },
  });
}

// Membatalkan proyek dan mengembalikan dana deposit tertahan ke saldo refund klien secara atomik
export async function cancelProject(projectId: string, requestHeaders?: Headers) {
  const session = await requireSession(requestHeaders);

  return db.$transaction(async (tx) => {
    const existing = await tx.project.findUnique({
      where: { id: projectId },
      include: { orders: { select: { id: true }, take: 1 } },
    });

    if (!existing) {
      throw new DalError(404, 'PROJECT_NOT_FOUND', 'Proyek tidak ditemukan.');
    }
    if (existing.clientId !== session.userId && session.role !== 'ADMIN') {
      throw new DalError(403, 'FORBIDDEN', 'Anda tidak berhak membatalkan proyek ini.');
    }
    // Tolak pembatalan jika sudah ada pesanan (order) aktif yang terikat dengan proyek ini
    if (existing.orders.length > 0) {
      throw new DalError(
        409,
        'PROJECT_HAS_ORDER',
        'Proyek tidak dapat dibatalkan karena sudah memiliki pesanan.'
      );
    }
    if (existing.status === 'CANCELLED' || existing.status === 'EXPIRED_REFUNDED') {
      throw new DalError(409, 'PROJECT_ALREADY_CLOSED', 'Proyek sudah dibatalkan sebelumnya.');
    }

    // Jika deposit proyek masih berstatus HELD, kembalikan ke refundBalanceIdr klien
    if (existing.depositStatus === 'HELD' && existing.depositAmountIdr > 0) {
      await refundProjectDeposit(tx, {
        clientId: existing.clientId,
        projectId: existing.id,
        amountIdr: existing.depositAmountIdr,
        actorUserId: session.userId,
        note: 'Pengembalian deposit karena pembatalan proyek oleh pemilik/Admin',
      });
    }

    return tx.project.update({
      where: { id: projectId },
      data: {
        status: 'CANCELLED',
        depositStatus: existing.depositStatus === 'HELD' ? 'REFUNDED' : existing.depositStatus,
      },
    });
  });
}
