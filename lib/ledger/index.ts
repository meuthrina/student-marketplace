/**
 * File ini berfungsi sebagai buku besar keuangan (Ledger) dan sistem Proteksi Dana (Escrow)
 * platform Studance. Mengelola perpindahan saldo antara activeBalanceIdr, heldBalanceIdr,
 * dan refundBalanceIdr secara atomik di dalam transaksi database Prisma serta mencatat
 * setiap mutasi ke riwayat WalletTransaction dan audit log keamanan.
 */

// Memastikan operasi keuangan hanya dieksekusi di sisi server
import 'server-only';
import { db } from '@/lib/db';
import type { Prisma } from '@/generated/prisma/client';
import { appendAuditLog } from '@/security/runtime/audit-logger';

// Alias tipe client transaksi Prisma agar seluruh operasi mutasi berjalan atomik (all-or-nothing)
export type LedgerTx = Prisma.TransactionClient;

// Custom error khusus mutasi dompet dengan status HTTP 409 (saldo kurang) atau 422 (nominal tidak valid)
export class LedgerError extends Error {
  public readonly status: 409 | 422;
  public readonly code: string;

  constructor(status: 409 | 422, code: string, message: string) {
    super(message);
    this.name = 'LedgerError';
    this.status = status;
    this.code = code;
  }
}

// Memastikan nominal transaksi murni berupa bilangan bulat positif Rupiah (> 0)
function assertPositiveIdr(amountIdr: number, label = 'amountIdr'): void {
  if (
    typeof amountIdr !== 'number' ||
    !Number.isSafeInteger(amountIdr) ||
    amountIdr <= 0
  ) {
    throw new LedgerError(
      422,
      'INVALID_AMOUNT_IDR',
      `${label} harus berupa bilangan bulat positif IDR.`
    );
  }
}

// Mencatat jejak mutasi keuangan ke audit.jsonl tanpa menggagalkan transaksi jika key dev belum disetel
function safeLedgerAudit(metadata: Record<string, string | number | boolean | null>, actorId: string) {
  try {
    appendAuditLog('ledger.mutation', metadata, { actorId });
  } catch {
    // Jangan membatalkan mutasi finansial bila kunci audit lokal belum dikonfigurasi di dev.
  }
}

// Mengambil dompet pengguna, atau otomatis membuatkan record Wallet bersaldo 0 jika belum ada
async function ensureWallet(tx: LedgerTx, userId: string) {
  return tx.wallet.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      activeBalanceIdr: 0,
      heldBalanceIdr: 0,
      refundBalanceIdr: 0,
    },
  });
}

/**
 * Menahan saldo aktif klien ke heldBalanceIdr saat checkout katalog jasa.
 * Dana dikunci di sistem escrow hingga pesanan selesai dan disetujui klien.
 */
export async function holdServiceCheckout(
  tx: LedgerTx,
  input: {
    clientId: string;
    orderId: string;
    amountIdr: number;
    actorUserId: string;
  }
) {
  assertPositiveIdr(input.amountIdr);
  const wallet = await ensureWallet(tx, input.clientId);

  if (wallet.activeBalanceIdr < input.amountIdr) {
    throw new LedgerError(
      409,
      'INSUFFICIENT_BALANCE',
      'Saldo aktif tidak mencukupi untuk menyelesaikan checkout jasa.'
    );
  }

  // Pindahkan dana dari saldo aktif ke saldo tertahan (escrow)
  const updated = await tx.wallet.update({
    where: { id: wallet.id },
    data: {
      activeBalanceIdr: { decrement: input.amountIdr },
      heldBalanceIdr: { increment: input.amountIdr },
    },
  });

  // Catat bukti mutasi beserta saldo sebelum & sesudah ke tabel WalletTransaction
  const ledgerTx = await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      type: 'SERVICE_CHECKOUT_HOLD',
      amountIdr: input.amountIdr,
      balanceBeforeIdr: wallet.activeBalanceIdr,
      balanceAfterIdr: updated.activeBalanceIdr,
      orderId: input.orderId,
      actorUserId: input.actorUserId,
      note: 'Penahanan sementara dana checkout jasa (Proteksi Dana)',
    },
  });

  safeLedgerAudit(
    {
      type: 'SERVICE_CHECKOUT_HOLD',
      orderId: input.orderId,
      amountIdr: input.amountIdr,
    },
    input.actorUserId
  );

  return ledgerTx;
}

/**
 * Menahan deposit anggaran proyek dari saldo aktif klien ke heldBalanceIdr
 * saat klien memublikasikan proyek baru di papan proyek.
 */
export async function holdProjectDeposit(
  tx: LedgerTx,
  input: {
    clientId: string;
    projectId: string;
    amountIdr: number;
    actorUserId: string;
  }
) {
  assertPositiveIdr(input.amountIdr);
  const wallet = await ensureWallet(tx, input.clientId);

  if (wallet.activeBalanceIdr < input.amountIdr) {
    throw new LedgerError(
      409,
      'INSUFFICIENT_BALANCE',
      'Saldo aktif tidak mencukupi untuk menahan deposit anggaran proyek.'
    );
  }

  const updated = await tx.wallet.update({
    where: { id: wallet.id },
    data: {
      activeBalanceIdr: { decrement: input.amountIdr },
      heldBalanceIdr: { increment: input.amountIdr },
    },
  });

  const ledgerTx = await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      type: 'PROJECT_DEPOSIT_HOLD',
      amountIdr: input.amountIdr,
      balanceBeforeIdr: wallet.activeBalanceIdr,
      balanceAfterIdr: updated.activeBalanceIdr,
      projectId: input.projectId,
      actorUserId: input.actorUserId,
      note: 'Penahanan sementara deposit proyek (Proteksi Dana)',
    },
  });

  safeLedgerAudit(
    {
      type: 'PROJECT_DEPOSIT_HOLD',
      projectId: input.projectId,
      amountIdr: input.amountIdr,
    },
    input.actorUserId
  );

  return ledgerTx;
}

/**
 * Mengembalikan deposit proyek dari heldBalanceIdr ke refundBalanceIdr klien
 * (misalnya saat proyek dibatalkan sebelum pemenang dipilih atau ada selisih anggaran).
 */
export async function refundProjectDeposit(
  tx: LedgerTx,
  input: {
    clientId: string;
    projectId: string;
    amountIdr: number;
    actorUserId: string;
    note?: string;
  }
) {
  assertPositiveIdr(input.amountIdr);
  const wallet = await ensureWallet(tx, input.clientId);

  if (wallet.heldBalanceIdr < input.amountIdr) {
    throw new LedgerError(
      409,
      'INSUFFICIENT_HELD_BALANCE',
      'Dana ditahan tidak mencukupi untuk pengembalian deposit proyek.'
    );
  }

  // Kurangi dana tertahan dan tambahkan ke kantong saldo refund klien
  const updated = await tx.wallet.update({
    where: { id: wallet.id },
    data: {
      heldBalanceIdr: { decrement: input.amountIdr },
      refundBalanceIdr: { increment: input.amountIdr },
    },
  });

  const ledgerTx = await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      type: 'PROJECT_DEPOSIT_REFUND',
      amountIdr: input.amountIdr,
      balanceBeforeIdr: wallet.heldBalanceIdr,
      balanceAfterIdr: updated.heldBalanceIdr,
      projectId: input.projectId,
      actorUserId: input.actorUserId,
      note: input.note ?? 'Pengembalian deposit proyek ke saldo refund klien',
    },
  });

  safeLedgerAudit(
    {
      type: 'PROJECT_DEPOSIT_REFUND',
      projectId: input.projectId,
      amountIdr: input.amountIdr,
    },
    input.actorUserId
  );

  return ledgerTx;
}

/**
 * Mencairkan dana pesanan dari heldBalanceIdr klien ke activeBalanceIdr penyedia jasa saat ACC/Approve.
 * (Atau saat admin memutuskan sengketa dimenangkan oleh penyedia jasa).
 */
export async function releaseOrderOnAcc(
  tx: LedgerTx,
  input: {
    clientId: string;
    providerId: string;
    orderId: string;
    amountIdr: number;
    actorUserId: string;
  }
) {
  assertPositiveIdr(input.amountIdr);

  const clientWallet = await ensureWallet(tx, input.clientId);
  if (clientWallet.heldBalanceIdr < input.amountIdr) {
    throw new LedgerError(
      409,
      'INSUFFICIENT_HELD_BALANCE',
      'Dana ditahan klien tidak mencukupi untuk pencairan pesanan.'
    );
  }

  const providerWallet = await ensureWallet(tx, input.providerId);

  // Lepaskan dana tertahan dari dompet klien dan tambahkan ke saldo aktif mahasiswa
  await tx.wallet.update({
    where: { id: clientWallet.id },
    data: { heldBalanceIdr: { decrement: input.amountIdr } },
  });

  const updatedProvider = await tx.wallet.update({
    where: { id: providerWallet.id },
    data: { activeBalanceIdr: { increment: input.amountIdr } },
  });

  const ledgerTx = await tx.walletTransaction.create({
    data: {
      walletId: providerWallet.id,
      type: 'ORDER_RELEASE_ACC',
      amountIdr: input.amountIdr,
      balanceBeforeIdr: providerWallet.activeBalanceIdr,
      balanceAfterIdr: updatedProvider.activeBalanceIdr,
      orderId: input.orderId,
      actorUserId: input.actorUserId,
      note: 'Pencairan Proteksi Dana setelah ACC/Approve klien',
    },
  });

  safeLedgerAudit(
    {
      type: 'ORDER_RELEASE_ACC',
      orderId: input.orderId,
      amountIdr: input.amountIdr,
    },
    input.actorUserId
  );

  return ledgerTx;
}

/**
 * Mengembalikan dana pesanan yang disengketakan dari heldBalanceIdr ke refundBalanceIdr klien
 * berdasarkan hasil putusan mediasi sengketa oleh Admin.
 */
export async function refundOrderOnDispute(
  tx: LedgerTx,
  input: {
    clientId: string;
    orderId: string;
    amountIdr: number;
    actorUserId: string;
    note?: string;
  }
) {
  assertPositiveIdr(input.amountIdr);
  const clientWallet = await ensureWallet(tx, input.clientId);

  if (clientWallet.heldBalanceIdr < input.amountIdr) {
    throw new LedgerError(
      409,
      'INSUFFICIENT_HELD_BALANCE',
      'Dana ditahan tidak mencukupi untuk pengembalian dana sengketa.'
    );
  }

  const updated = await tx.wallet.update({
    where: { id: clientWallet.id },
    data: {
      heldBalanceIdr: { decrement: input.amountIdr },
      refundBalanceIdr: { increment: input.amountIdr },
    },
  });

  const ledgerTx = await tx.walletTransaction.create({
    data: {
      walletId: clientWallet.id,
      type: 'ORDER_DISPUTE_REFUND',
      amountIdr: input.amountIdr,
      balanceBeforeIdr: clientWallet.heldBalanceIdr,
      balanceAfterIdr: updated.heldBalanceIdr,
      orderId: input.orderId,
      actorUserId: input.actorUserId,
      note: input.note ?? 'Pengembalian dana berdasarkan putusan mediasi Admin',
    },
  });

  safeLedgerAudit(
    {
      type: 'ORDER_DISPUTE_REFUND',
      orderId: input.orderId,
      amountIdr: input.amountIdr,
    },
    input.actorUserId
  );

  return ledgerTx;
}

/**
 * Penarikan saldo aktif pengguna secara atomik di dalam `db.$transaction(...)`.
 * Menolak nominal <= 0 atau melebihi `activeBalanceIdr`.
 */
export async function withdrawActiveBalance(input: {
  userId: string;
  amountIdr: number;
  destinationNote: string;
  actorUserId: string;
}) {
  assertPositiveIdr(input.amountIdr);

  // Jalankan dalam transaksi database tunggal untuk mencegah race condition penarikan ganda
  return db.$transaction(async (tx) => {
    const wallet = await ensureWallet(tx, input.userId);

    if (wallet.activeBalanceIdr < input.amountIdr) {
      throw new LedgerError(
        409,
        'INSUFFICIENT_BALANCE',
        'Saldo aktif tidak mencukupi untuk nominal penarikan yang diminta.'
      );
    }

    const updated = await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        activeBalanceIdr: { decrement: input.amountIdr },
      },
    });

    const ledgerTx = await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: 'WITHDRAW',
        amountIdr: input.amountIdr,
        balanceBeforeIdr: wallet.activeBalanceIdr,
        balanceAfterIdr: updated.activeBalanceIdr,
        actorUserId: input.actorUserId,
        note: input.destinationNote.trim().normalize('NFC'),
      },
    });

    safeLedgerAudit(
      {
        type: 'WITHDRAW',
        amountIdr: input.amountIdr,
      },
      input.actorUserId
    );

    return ledgerTx;
  });
}
