/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk modul Dompet (Wallet):
 * mengambil ringkasan saldo pengguna (aktif, tertahan/escrow, dan refund) beserta
 * riwayat mutasi transaksi yang terpaginasi, serta memproses pengajuan penarikan
 * dana (withdraw) secara aman milik pengguna yang sedang login.
 */

// Memastikan operasi dompet dan kueri database hanya berjalan di sisi server
import 'server-only';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth/guards';
import {
  walletQuerySchema,
  withdrawSchema,
  type WalletQuery,
  type WithdrawInput,
} from '@/lib/validations/dompet';
import { withdrawActiveBalance } from '@/lib/ledger';
import { logSecurityEvent } from '@/security/runtime/audit-logger';

// Mengambil rincian saldo dompet dan daftar riwayat mutasi transaksi milik pengguna aktif
export async function getWalletSummary(
  rawQuery: Partial<WalletQuery> = {},
  requestHeaders?: Headers
) {
  // 1. Pastikan pengguna memiliki sesi login aktif & validasi parameter paginasi
  const session = await requireSession(requestHeaders);
  const query = walletQuerySchema.parse(rawQuery);
  const skip = (query.page - 1) * query.limit;

  // 2. Ambil data dompet pengguna, atau otomatis buatkan dompet bersaldo 0 jika belum ada
  const wallet = await db.wallet.upsert({
    where: { userId: session.userId },
    update: {},
    create: {
      userId: session.userId,
      activeBalanceIdr: 0,
      heldBalanceIdr: 0,
      refundBalanceIdr: 0,
    },
  });

  // 3. Ambil daftar riwayat transaksi dompet terbaru sesuai halaman (page) dan batas (limit)
  const transactions = await db.walletTransaction.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: 'desc' },
    skip,
    take: query.limit,
    select: {
      id: true,
      type: true,
      amountIdr: true,
      balanceBeforeIdr: true,
      balanceAfterIdr: true,
      orderId: true,
      projectId: true,
      note: true,
      createdAt: true,
    },
  });

  return {
    activeBalanceIdr: wallet.activeBalanceIdr,
    heldBalanceIdr: wallet.heldBalanceIdr,
    refundBalanceIdr: wallet.refundBalanceIdr,
    transactions,
  };
}

// Memproses permintaan penarikan dana dari saldo aktif milik pengguna yang sedang login
export async function requestWithdraw(
  rawInput: WithdrawInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = withdrawSchema.parse(rawInput);

  // Teruskan ke ledger untuk memotong activeBalanceIdr secara atomik (userId dikunci dari sesi)
  const result = await withdrawActiveBalance({
    userId: session.userId,
    amountIdr: input.amountIdr,
    destinationNote: input.destinationNote,
    actorUserId: session.userId,
  });

  // Catat event permintaan penarikan saldo tanpa menyertakan detail rekening mentah
  logSecurityEvent(
    'wallet.withdraw_requested',
    {
      amountIdr: input.amountIdr,
      route: '/api/v1/dompet/withdraw',
      result: 'ok',
    },
    { actorId: session.userId }
  );

  return result;
}
