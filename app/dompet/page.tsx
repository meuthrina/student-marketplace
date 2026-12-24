import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth/guards';
import { getWalletSummary } from '@/lib/dal/dompet';
import { DompetClient } from '@/components/features/dompet/DompetClient';

export const metadata: Metadata = {
  title: 'Dompet & Withdraw | Studance',
};


export default async function DompetPage() {
  try {
    await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+mengakses+dompet+Proteksi+Dana.');
  }

  const summary = await getWalletSummary({ page: 1, limit: 30 });

  return (
    <DompetClient
      initialActiveIdr={summary.activeBalanceIdr}
      initialHeldIdr={summary.heldBalanceIdr}
      initialRefundIdr={summary.refundBalanceIdr}
      initialTransactions={summary.transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amountIdr: t.amountIdr,
        balanceBeforeIdr: t.balanceBeforeIdr,
        balanceAfterIdr: t.balanceAfterIdr,
        note: t.note,
        createdAt: t.createdAt.toISOString(),
      }))}
    />
  );
}

export const instant = false;
