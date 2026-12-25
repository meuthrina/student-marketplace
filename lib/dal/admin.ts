/**
 * File ini berfungsi sebagai Data Access Layer (DAL) khusus Administrator (/admin):
 * seluruh fungsi di dalamnya dilindungi oleh guard `requireRole('ADMIN')` untuk menangani
 * antrean & keputusan verifikasi KTM mahasiswa, mediasi sengketa pesanan beserta aliran
 * dana escrow (cair ke mahasiswa atau refund ke klien), serta takedown listing jasa/proyek.
 */

// Memastikan seluruh operasi administratif, mutasi ledger, dan audit hanya berjalan di server
import 'server-only';
import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import { requireRole } from '@/lib/auth/guards';
import {
  resolveDisputeSchema,
  reviewKtmSchema,
  revokeSigningKeySchema,
  rotateSigningKeySchema,
  takedownListingSchema,
  type ResolveDisputeInput,
  type ReviewKtmInput,
  type RevokeSigningKeyInput,
  type RotateSigningKeyInput,
  type TakedownListingInput,
} from '@/lib/validations/admin';
import { refundOrderOnDispute, releaseOrderOnAcc } from '@/lib/ledger';
import {
  computePublicKeyFingerprint,
  generateManagedEd25519KeyPair,
} from '@/lib/crypto/key-lifecycle';
import { appendAuditLog } from '@/security/runtime/audit-logger';
import { DalError } from './errors';

// Mencatat setiap keputusan strategis Admin ke dalam audit log berantai (audit.jsonl)
function safeAdminAudit(
  event:
    | 'ktm.reviewed'
    | 'dispute.resolved'
    | 'moderation.action'
    | 'crypto.key_rotated'
    | 'crypto.key_revoked',
  metadata: Record<string, string | number | boolean | null>,
  actorId: string
) {
  try {
    appendAuditLog(event, metadata, { actorId });
  } catch {
    // Jangan gagalkan operasi admin bila kunci audit lokal belum disetel di dev.
  }
}

// Mengambil daftar pengajuan verifikasi KTM manual yang masih menunggu (PENDING), diurutkan dari yang terlama
export async function listPendingKtmVerifications(requestHeaders?: Headers) {
  await requireRole('ADMIN', requestHeaders);

  return db.studentVerification.findMany({
    where: { method: 'KTM_MANUAL', status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      ktmFile: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } },
    },
  });
}

// Memutuskan persetujuan (APPROVED) atau penolakan (REJECTED) atas pengajuan KTM mahasiswa
export async function reviewKtmVerification(
  rawInput: ReviewKtmInput,
  requestHeaders?: Headers
) {
  const admin = await requireRole('ADMIN', requestHeaders);
  const input = reviewKtmSchema.parse(rawInput);

  const verification = await db.studentVerification.findUnique({
    where: { id: input.verificationId },
  });
  if (!verification) {
    throw new DalError(404, 'VERIFICATION_NOT_FOUND', 'Pengajuan verifikasi tidak ditemukan.');
  }
  if (verification.status !== 'PENDING') {
    throw new DalError(409, 'ALREADY_REVIEWED', 'Pengajuan verifikasi ini sudah diputuskan.');
  }

  // Transaksi atomik: perbarui status tiket verifikasi dan status mahasiswa pada tabel User sekaligus
  const reviewedAt = new Date();
  const updated = await db.$transaction(async (tx) => {
    const nextVerification = await tx.studentVerification.update({
      where: { id: verification.id },
      data: {
        status: input.decision,
        reviewedByAdminId: admin.userId,
        reviewedAt,
        rejectionReason: input.decision === 'REJECTED' ? input.rejectionReason ?? null : null,
      },
    });

    await tx.user.update({
      where: { id: verification.userId },
      data: {
        studentStatus: input.decision === 'APPROVED' ? 'VERIFIED' : 'REJECTED',
      },
    });

    return nextVerification;
  });

  safeAdminAudit(
    'ktm.reviewed',
    {
      verificationId: verification.id,
      targetUserId: verification.userId,
      decision: input.decision,
    },
    admin.userId
  );

  return updated;
}

// Mengambil daftar tiket sengketa pesanan yang masih terbuka atau sedang ditinjau Admin
export async function listDisputeTickets(requestHeaders?: Headers) {
  await requireRole('ADMIN', requestHeaders);

  return db.disputeTicket.findMany({
    where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } },
    orderBy: { createdAt: 'asc' },
    include: {
      openedBy: { select: { id: true, name: true, email: true } },
      order: {
        select: {
          id: true,
          orderType: true,
          amountIdr: true,
          clientId: true,
          providerId: true,
          status: true,
        },
      },
    },
  });
}

// Menyelesaikan sengketa pesanan dan mengeksekusi perpindahan dana escrow sesuai putusan Admin
export async function resolveDisputeTicket(
  rawInput: ResolveDisputeInput,
  requestHeaders?: Headers
) {
  const admin = await requireRole('ADMIN', requestHeaders);
  const input = resolveDisputeSchema.parse(rawInput);

  const ticket = await db.disputeTicket.findUnique({
    where: { id: input.disputeId },
    include: { order: true },
  });
  if (!ticket) {
    throw new DalError(404, 'DISPUTE_NOT_FOUND', 'Tiket sengketa tidak ditemukan.');
  }
  if (!['OPEN', 'UNDER_REVIEW'].includes(ticket.status)) {
    throw new DalError(409, 'DISPUTE_ALREADY_RESOLVED', 'Tiket sengketa sudah diselesaikan.');
  }

  // Transaksi atomik: arahkan dana tertahan (escrow) ke mahasiswa atau refund ke klien, lalu tutup tiket
  const resolvedAt = new Date();
  const updated = await db.$transaction(async (tx) => {
    if (input.decision === 'RESOLVED_RELEASE_PROVIDER') {
      // Putusan memenangkan mahasiswa: cairkan dana escrow ke saldo aktif penyedia jasa
      await releaseOrderOnAcc(tx, {
        clientId: ticket.order.clientId,
        providerId: ticket.order.providerId,
        orderId: ticket.order.id,
        amountIdr: ticket.order.amountIdr,
        actorUserId: admin.userId,
      });

      await tx.order.update({
        where: { id: ticket.order.id },
        data: { status: 'COMPLETED_ACC', approvedAt: resolvedAt },
      });
    } else {
      // Putusan memenangkan klien: kembalikan dana escrow ke kantong saldo refund klien
      await refundOrderOnDispute(tx, {
        clientId: ticket.order.clientId,
        orderId: ticket.order.id,
        amountIdr: ticket.order.amountIdr,
        actorUserId: admin.userId,
        note: `Putusan mediasi Admin: ${input.resolutionNote}`,
      });

      await tx.order.update({
        where: { id: ticket.order.id },
        data: { status: 'REFUNDED' },
      });
    }

    return tx.disputeTicket.update({
      where: { id: ticket.id },
      data: {
        status: input.decision,
        mediatorAdminId: admin.userId,
        resolutionNote: input.resolutionNote,
        resolvedAt,
      },
    });
  });

  safeAdminAudit(
    'dispute.resolved',
    {
      disputeId: ticket.id,
      orderId: ticket.order.id,
      decision: input.decision,
    },
    admin.userId
  );

  return updated;
}

// Menurunkan (takedown) layanan jasa atau proyek yang melanggar ketentuan platform
export async function takedownListing(
  rawInput: TakedownListingInput,
  requestHeaders?: Headers
) {
  const admin = await requireRole('ADMIN', requestHeaders);
  const input = takedownListingSchema.parse(rawInput);

  // Cabang 1: Takedown pada katalog jasa (SERVICE)
  if (input.listingType === 'SERVICE') {
    const existing = await db.service.findUnique({ where: { id: input.listingId } });
    if (!existing) {
      throw new DalError(404, 'SERVICE_NOT_FOUND', 'Layanan jasa tidak ditemukan.');
    }
    const updated = await db.service.update({
      where: { id: input.listingId },
      data: { status: 'TAKEDOWN', moderationReason: input.reason },
    });

    safeAdminAudit(
      'moderation.action',
      { listingType: 'SERVICE', listingId: input.listingId, action: 'TAKEDOWN' },
      admin.userId
    );
    return updated;
  }

  // Cabang 2: Takedown pada papan proyek (PROJECT)
  const existing = await db.project.findUnique({ where: { id: input.listingId } });
  if (!existing) {
    throw new DalError(404, 'PROJECT_NOT_FOUND', 'Proyek tidak ditemukan.');
  }
  const updated = await db.project.update({
    where: { id: input.listingId },
    data: { status: 'TAKEDOWN', moderationReason: input.reason },
  });

  safeAdminAudit(
    'moderation.action',
    { listingType: 'PROJECT', listingId: input.listingId, action: 'TAKEDOWN' },
    admin.userId
  );
  return updated;
}

// ============================================================================
// MANAJEMEN SIKLUS HIDUP KUNCI ED25519 (TUGAS 3 KRIPTOGRAFI)
// ============================================================================

// Mengambil daftar metadata publik seluruh kunci Ed25519 dari terbaru (tanpa kunci privat)
export async function listSigningKeys(requestHeaders?: Headers) {
  await requireRole('ADMIN', requestHeaders);

  const records = await db.signingKeyRecord.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      keyId: true,
      status: true,
      fingerprintSha256: true,
      publicKeyPem: true,
      isActive: true,
      isRevoked: true,
      createdAt: true,
      deactivatedAt: true,
      revokedSince: true,
      revokedAt: true,
      revocationReason: true,
      revokedReason: true,
    },
  });

  return records.map((r) => ({
    keyId: r.keyId,
    status: r.isRevoked ? 'REVOKED' : r.status,
    fingerprintSha256:
      r.fingerprintSha256 || computePublicKeyFingerprint(r.publicKeyPem),
    publicKeyPem: r.publicKeyPem,
    isActive: r.isActive,
    isRevoked: r.isRevoked,
    createdAt: r.createdAt,
    deactivatedAt: r.deactivatedAt,
    revokedSince: r.revokedSince,
    revokedAt: r.revokedAt,
    revocationReason: r.revocationReason ?? r.revokedReason ?? null,
  }));
}

// Merotasi kunci Ed25519: menonaktifkan kunci ACTIVE lama menjadi DEACTIVATED dan mengaktifkan kunci baru
export async function rotateSigningKey(
  requestHeaders?: Headers,
  rawInput?: RotateSigningKeyInput
) {
  const admin = await requireRole('ADMIN', requestHeaders);
  const input = rotateSigningKeySchema.parse(rawInput ?? {});

  const now = new Date();
  const stamp = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const suffix = randomBytes(3).toString('hex');
  const newKid = `studance-ed25519-${stamp}-${suffix}`;

  const generated = generateManagedEd25519KeyPair(newKid);

  const result = await db.$transaction(async (tx) => {
    const deactivated = await tx.signingKeyRecord.updateMany({
      where: { status: 'ACTIVE' },
      data: {
        status: 'DEACTIVATED',
        isActive: false,
        deactivatedAt: now,
      },
    });

    const created = await tx.signingKeyRecord.create({
      data: {
        keyId: generated.kid,
        publicKeyPem: generated.publicKeyPem,
        status: 'ACTIVE',
        fingerprintSha256: generated.fingerprintSha256,
        isActive: true,
        isRevoked: false,
      },
      select: {
        keyId: true,
        status: true,
        fingerprintSha256: true,
        publicKeyPem: true,
        isActive: true,
        isRevoked: true,
        createdAt: true,
        deactivatedAt: true,
        revokedSince: true,
        revokedAt: true,
        revocationReason: true,
      },
    });

    return { created, deactivatedCount: deactivated.count };
  });

  safeAdminAudit(
    'crypto.key_rotated',
    {
      newKid: result.created.keyId,
      fingerprintSha256: result.created.fingerprintSha256,
      deactivatedCount: result.deactivatedCount,
      reason: input.reason ?? null,
    },
    admin.userId
  );

  return result.created;
}

// Mencabut kunci Ed25519 secara darurat (REVOKED) disertai waktu dugaan kebocoran (revokedSince)
export async function revokeSigningKey(
  requestHeaders: Headers | undefined,
  rawInput: RevokeSigningKeyInput
) {
  const admin = await requireRole('ADMIN', requestHeaders);
  const input = revokeSigningKeySchema.parse(rawInput);

  const existing = await db.signingKeyRecord.findUnique({
    where: { keyId: input.kid },
  });
  if (!existing) {
    throw new DalError(404, 'SIGNING_KEY_NOT_FOUND', 'Kunci penandatanganan tidak ditemukan.');
  }
  if (existing.status === 'REVOKED' || existing.isRevoked) {
    throw new DalError(409, 'KEY_ALREADY_REVOKED', 'Kunci ini sudah berada dalam status REVOKED.');
  }

  const now = new Date();
  const revokedSinceDate = new Date(input.revokedSince);

  const updated = await db.signingKeyRecord.update({
    where: { keyId: input.kid },
    data: {
      status: 'REVOKED',
      isActive: false,
      isRevoked: true,
      revokedAt: now,
      revokedSince: revokedSinceDate,
      revocationReason: input.reason,
      revokedReason: input.reason,
    },
    select: {
      keyId: true,
      status: true,
      fingerprintSha256: true,
      publicKeyPem: true,
      isActive: true,
      isRevoked: true,
      createdAt: true,
      deactivatedAt: true,
      revokedSince: true,
      revokedAt: true,
      revocationReason: true,
    },
  });

  safeAdminAudit(
    'crypto.key_revoked',
    {
      kid: updated.keyId,
      revokedSince: revokedSinceDate.toISOString(),
      reason: input.reason,
    },
    admin.userId
  );

  return updated;
}
