/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk seluruh siklus transaksi pesanan
 * (Orders): pembuatan pesanan dari katalog jasa maupun pemenang proposal proyek, pengunggahan
 * berkas hasil kerja (deliverables) tervalidasi SHA-256, persetujuan klien (ACC) disertai
 * pencairan dana escrow dan penerbitan bukti tanda tangan digital Ed25519, serta pengajuan
 * sengketa (dispute) pesanan.
 */

// Memastikan seluruh operasi transaksi, penyimpanan file, dan penandatanganan hanya berjalan di server
import 'server-only';
import fs from 'node:fs';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth/guards';
import {
  createOrderSchema,
  deliverablesSchema,
  openDisputeSchema,
  type CreateOrderInput,
  type OpenDisputeInput,
} from '@/lib/validations/pesanan';
import { holdServiceCheckout, releaseOrderOnAcc } from '@/lib/ledger';
import {
  hashDeliverableBuffer,
  signCompletionProof,
} from '@/lib/crypto/signature';
import { loadManagedPrivateKey } from '@/lib/crypto/key-lifecycle';
import { buildProposalAad, openData } from '@/lib/crypto/symmetric';
import { validateUploadedFile } from '@/security/runtime/file-validator';
import { appendAuditLog } from '@/security/runtime/audit-logger';
import { writePrivateFile } from './storage';
import { DalError } from './errors';
import { sendOrderStatusEmail } from '@/lib/eksternal/email';

// Memuat kunci privat Ed25519 platform dari environment variable atau file lokal untuk tanda tangan bukti pesanan
function loadActiveSigningPrivateKey(): string {
  const inlineKey = process.env.STUDANCE_ED25519_PRIVATE_KEY?.trim();
  if (inlineKey) {
    // Ubah literal '\n' dari satu baris .env menjadi karakter newline asli untuk format PEM
    return inlineKey.replace(/\\n/g, '\n');
  }

  const keyPath = process.env.STUDANCE_ED25519_PRIVATE_KEY_PATH?.trim();
  if (keyPath && fs.existsSync(keyPath)) {
    return fs.readFileSync(keyPath, 'utf-8').trim();
  }

  throw new DalError(
    500,
    'SIGNING_KEY_UNAVAILABLE',
    'Kunci privat penandatanganan Ed25519 platform belum dikonfigurasi.'
  );
}

// Mencatat event penting pesanan (penerbitan tanda tangan digital & pembukaan sengketa) ke audit.jsonl
function safeAudit(
  event: 'dispute.opened' | 'crypto.signature_issued',
  metadata: Record<string, string | number | boolean | null>,
  actorId: string
) {
  try {
    appendAuditLog(event, metadata, { actorId });
  } catch {
    // Jangan gagalkan transaksi utama bila kunci audit log lokal belum disetel.
  }
}

// Membuat pesanan baru: baik checkout paket Katalog Jasa ('SERVICE') maupun pemilihan pemenang Proyek ('PROJECT')
export async function createOrder(
  rawInput: CreateOrderInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = createOrderSchema.parse(rawInput);

  // Jalur 1: Pemesanan langsung dari Katalog Jasa (menahan saldo aktif klien ke escrow)
  if (input.orderType === 'SERVICE') {
    const service = await db.service.findUnique({
      where: { id: input.serviceId },
      include: {
        packages: { where: { id: input.servicePackageId } },
      },
    });

    if (!service || service.status !== 'ACTIVE') {
      throw new DalError(404, 'SERVICE_NOT_FOUND', 'Layanan jasa aktif tidak ditemukan.');
    }
    const pkg = service.packages[0];
    if (!pkg) {
      throw new DalError(404, 'PACKAGE_NOT_FOUND', 'Paket layanan tidak ditemukan.');
    }
    if (service.providerId === session.userId) {
      throw new DalError(
        409,
        'SELF_ORDER_FORBIDDEN',
        'Penyedia jasa tidak dapat memesan layanannya sendiri.'
      );
    }

    // Buat order PAID_HELD dan potong saldo aktif klien ke heldBalanceIdr secara atomik
    return db.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderType: 'SERVICE',
          clientId: session.userId,
          providerId: service.providerId,
          serviceId: service.id,
          servicePackageId: pkg.id,
          amountIdr: pkg.priceIdr,
          status: 'PAID_HELD',
          maxRevisions: pkg.maxRevisions,
        },
      });

      await holdServiceCheckout(tx, {
        clientId: session.userId,
        orderId: order.id,
        amountIdr: pkg.priceIdr,
        actorUserId: session.userId,
      });

      return order;
    });
  }

  // Jalur 2: Pembuatan pesanan dari pemilihan proposal pemenang pada Papan Proyek ('PROJECT')
  const project = await db.project.findUnique({
    where: { id: input.projectId },
    include: {
      proposals: { where: { id: input.proposalId } },
    },
  });

  if (!project) {
    throw new DalError(404, 'PROJECT_NOT_FOUND', 'Proyek tidak ditemukan.');
  }
  if (project.clientId !== session.userId) {
    throw new DalError(403, 'FORBIDDEN', 'Hanya pemilik proyek yang dapat memilih proposal.');
  }
  if (project.status !== 'OPEN') {
    throw new DalError(409, 'PROJECT_NOT_OPEN', 'Proyek tidak berada dalam status OPEN.');
  }
  if (project.depositStatus !== 'HELD') {
    throw new DalError(
      409,
      'DEPOSIT_NOT_HELD',
      'Deposit proyek tidak sedang dalam status HELD.'
    );
  }

  const proposal = project.proposals[0];
  if (!proposal) {
    throw new DalError(404, 'PROPOSAL_NOT_FOUND', 'Proposal tidak ditemukan pada proyek ini.');
  }

  // Dekripsi proposal pemenang untuk mengambil nominal penawaran (bid) yang disepakati
  let agreedAmountIdr = project.depositAmountIdr;
  try {
    const aad = buildProposalAad(project.id, proposal.studentId);
    const plaintext = openData(
      {
        ciphertext: proposal.ciphertext,
        nonce: proposal.nonce,
        authTag: proposal.authTag,
        keyVersion: proposal.keyVersion,
      },
      'proposal-encryption',
      aad
    );
    const parsed = JSON.parse(plaintext.toString('utf-8')) as {
      nominalPenawaran?: number;
    };
    if (
      typeof parsed.nominalPenawaran === 'number' &&
      Number.isSafeInteger(parsed.nominalPenawaran) &&
      parsed.nominalPenawaran > 0 &&
      parsed.nominalPenawaran <= project.depositAmountIdr
    ) {
      agreedAmountIdr = parsed.nominalPenawaran;
    }
  } catch {
    // Fallback ke deposit proyek bila dekripsi tidak diperlukan atau gagal di luar uji
  }

  // Transaksi atomik: buat order, tandai pemenang ACCEPTED, tolak proposal lain, dan kunci proyek ke IN_PROGRESS
  return db.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderType: 'PROJECT',
        clientId: project.clientId,
        providerId: proposal.studentId,
        projectId: project.id,
        proposalId: proposal.id,
        amountIdr: agreedAmountIdr,
        status: 'PAID_HELD',
      },
    });

    await tx.proposal.update({
      where: { id: proposal.id },
      data: { status: 'ACCEPTED' },
    });

    await tx.proposal.updateMany({
      where: {
        projectId: project.id,
        id: { not: proposal.id },
        status: { in: ['SUBMITTED', 'SHORTLISTED'] },
      },
      data: { status: 'REJECTED' },
    });

    await tx.project.update({
      where: { id: project.id },
      data: {
        status: 'IN_PROGRESS',
        depositStatus: 'ALLOCATED_TO_ORDER',
      },
    });

    return order;
  });
}

// Mengunggah berkas hasil kerja (deliverables) oleh mahasiswa penyedia jasa dan menghitung hash SHA-256-nya
export async function uploadDeliverables(
  orderId: string,
  input: {
    fileName: string;
    fileBuffer: Buffer;
    deliverableNote: string;
  },
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const parsedNote = deliverablesSchema.parse({ deliverableNote: input.deliverableNote });

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new DalError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }
  if (order.providerId !== session.userId) {
    throw new DalError(
      403,
      'FORBIDDEN',
      'Hanya penyedia jasa pesanan ini yang dapat mengunggah deliverables.'
    );
  }
  if (!['PAID_HELD', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(order.status)) {
    throw new DalError(
      409,
      'INVALID_ORDER_STATUS',
      'Status pesanan saat ini tidak mengizinkan unggahan deliverables.'
    );
  }

  // Validasi ukuran, ekstensi, dan magic bytes biner berkas unggahan
  const fileCheck = validateUploadedFile(input.fileName, input.fileBuffer);
  if (!fileCheck.valid || !fileCheck.detectedMimeType || !fileCheck.normalizedExtension) {
    if (fileCheck.reason === 'FILE_TOO_LARGE') {
      throw new DalError(413, 'FILE_TOO_LARGE', 'Ukuran berkas deliverables melebihi batas maksimum.');
    }
    throw new DalError(
      422,
      fileCheck.reason ?? 'INVALID_FILE',
      'Berkas deliverables tidak valid atau magic bytes tidak sesuai ekstensi (.pdf/.png/.jpg).'
    );
  }

  // Hitung sidik jari SHA-256 berkas dan simpan ke direktori privat di luar folder publik
  const sha256 = hashDeliverableBuffer(input.fileBuffer);
  const storagePath = writePrivateFile(
    'deliverables',
    fileCheck.normalizedExtension,
    input.fileBuffer
  );

  // Simpan metadata FileAsset dan perbarui status pesanan menjadi DELIVERED
  return db.$transaction(async (tx) => {
    const fileAsset = await tx.fileAsset.create({
      data: {
        ownerId: session.userId,
        category: 'ORDER_DELIVERABLE',
        storagePath,
        originalName: input.fileName.trim().normalize('NFC'),
        mimeType: fileCheck.detectedMimeType!,
        sizeBytes: input.fileBuffer.length,
        sha256,
        isEncrypted: false,
      },
    });

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: 'DELIVERED',
        deliverableNote: parsedNote.deliverableNote,
        deliverableFileId: fileAsset.id,
        deliverableSha256: sha256,
      },
    });
  });
}

// Persetujuan hasil kerja (ACC) oleh klien: mencairkan dana escrow ke mahasiswa & menerbitkan bukti Ed25519
export async function approveOrderAcc(orderId: string, requestHeaders?: Headers) {
  const session = await requireSession(requestHeaders);

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new DalError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }
  if (order.clientId !== session.userId) {
    throw new DalError(
      403,
      'FORBIDDEN',
      'Hanya klien pemilik pesanan yang dapat memberikan ACC/Approve.'
    );
  }
  if (order.status !== 'DELIVERED') {
    throw new DalError(
      409,
      'ORDER_NOT_DELIVERED',
      'ACC/Approve hanya dapat dilakukan saat pesanan berstatus DELIVERED.'
    );
  }
  if (!order.deliverableSha256) {
    throw new DalError(
      409,
      'MISSING_DELIVERABLE_HASH',
      'Hash SHA-256 deliverables tidak tersedia untuk ditandatangani.'
    );
  }

  // Ambil kunci penandatangan berstatus ACTIVE terbaru dan tanda tangani bukti penyelesaian pesanan
  const signingKey = await db.signingKeyRecord.findFirst({
    where: { status: 'ACTIVE', isRevoked: false },
    orderBy: { createdAt: 'desc' },
  });
  if (!signingKey) {
    throw new DalError(
      500,
      'ACTIVE_SIGNING_KEY_MISSING',
      'Tidak ada kunci penandatanganan Ed25519 aktif yang tersedia.'
    );
  }

  let privateKeyPem: string;
  try {
    privateKeyPem = loadManagedPrivateKey(signingKey.keyId);
  } catch {
    privateKeyPem = loadActiveSigningPrivateKey();
  }
  const approvedAt = new Date();

  const signed = signCompletionProof(
    {
      orderId: order.id,
      orderType: order.orderType,
      clientId: order.clientId,
      providerId: order.providerId,
      amountIdr: order.amountIdr,
      approvedAt: approvedAt.toISOString(),
      deliverableSha256: order.deliverableSha256,
    },
    privateKeyPem,
    signingKey.keyId
  );

  // Transaksi atomik: cairkan dana escrow, ubah status order/proyek selesai, dan simpan sertifikat portofolio
  const result = await db.$transaction(async (tx) => {
    await releaseOrderOnAcc(tx, {
      clientId: order.clientId,
      providerId: order.providerId,
      orderId: order.id,
      amountIdr: order.amountIdr,
      actorUserId: session.userId,
    });

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'COMPLETED_ACC',
        approvedAt,
      },
    });

    if (order.projectId) {
      await tx.project.update({
        where: { id: order.projectId },
        data: { status: 'COMPLETED' },
      });
    }

    const completionProof = await tx.completionProof.create({
      data: {
        orderId: order.id,
        clientId: order.clientId,
        providerId: order.providerId,
        keyId: signed.keyId,
        canonicalPayload: signed.canonicalPayload,
        deliverableSha256: signed.deliverableSha256,
        signature: signed.signature,
        signedAt: approvedAt,
      },
      select: {
        id: true,
        orderId: true,
        keyId: true,
        deliverableSha256: true,
        signature: true,
        signedAt: true,
      },
    });

    return { order: updatedOrder, completionProof };
  });

  safeAudit(
    'crypto.signature_issued',
    {
      orderId: order.id,
      keyId: signed.keyId,
      proofId: result.completionProof.id,
    },
    session.userId
  );

  // Kirim notifikasi email status pesanan selesai (ACC) secara best-effort pasca-commit DB
  try {
    const participants = await db.user.findMany({
      where: { id: { in: [order.clientId, order.providerId] } },
      select: { id: true, email: true },
    });
    const statusLabel = 'Selesai (ACC)';
    const summary = `Pesanan sebesar Rp${order.amountIdr.toLocaleString('id-ID')} telah disetujui klien. Dana escrow dicairkan ke saldo penyedia jasa dan bukti tanda tangan digital Ed25519 telah diterbitkan.`;

    await Promise.allSettled(
      participants.map((participant) =>
        sendOrderStatusEmail({
          to: participant.email,
          orderId: order.id,
          statusLabel,
          summary,
        })
      )
    );
  } catch {
    // Kegagalan pengiriman email tidak boleh membatalkan ACC maupun memicu HTTP 500
  }

  return result;
}

// Membuka tiket sengketa (dispute) pesanan oleh klien atau mahasiswa untuk dimediasi oleh Admin
export async function openOrderDispute(
  orderId: string,
  rawInput: OpenDisputeInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = openDisputeSchema.parse(rawInput);

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new DalError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }
  if (order.clientId !== session.userId && order.providerId !== session.userId) {
    throw new DalError(
      403,
      'FORBIDDEN',
      'Hanya pihak klien atau penyedia jasa pesanan ini yang dapat mengajukan komplain.'
    );
  }
  if (!['PAID_HELD', 'IN_PROGRESS', 'DELIVERED', 'REVISION_REQUESTED'].includes(order.status)) {
    throw new DalError(
      409,
      'INVALID_ORDER_STATUS',
      'Pesanan tidak dapat disengketakan pada status saat ini.'
    );
  }

  // Ubah status pesanan menjadi DISPUTED (membekukan pencairan dana) dan buat tiket sengketa baru
  const dispute = await db.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'DISPUTED' },
    });

    return tx.disputeTicket.create({
      data: {
        orderId: order.id,
        openedById: session.userId,
        reason: input.reason,
        status: 'OPEN',
      },
      select: {
        id: true,
        orderId: true,
        status: true,
        createdAt: true,
      },
    });
  });

  safeAudit(
    'dispute.opened',
    { orderId: order.id, disputeId: dispute.id },
    session.userId
  );

  return {
    disputeId: dispute.id,
    orderId: dispute.orderId,
    status: dispute.status,
    createdAt: dispute.createdAt,
  };
}
