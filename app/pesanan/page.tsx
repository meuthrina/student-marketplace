import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth/guards';
import { db } from '@/lib/db';
import {
  PesananWorkspace,
  type OrderWorkspaceItem,
} from '@/components/features/pesanan/PesananWorkspace';

export const metadata: Metadata = {
  title: 'Pesanan Saya | Studance',
};


export default async function PesananPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+melihat+ruang+kerja+pesanan.');
  }

  const [clientRows, providerRows] = await Promise.all([
    db.order.findMany({
      where: { clientId: session.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        provider: { select: { name: true } },
        service: { select: { title: true } },
        project: { select: { title: true } },
        completionProof: { select: { id: true, keyId: true } },
      },
    }),
    db.order.findMany({
      where: { providerId: session.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { name: true } },
        service: { select: { title: true } },
        project: { select: { title: true } },
        completionProof: { select: { id: true, keyId: true } },
      },
    }),
  ]);

  const mapClient: OrderWorkspaceItem[] = clientRows.map((o) => ({
    id: o.id,
    orderType: o.orderType,
    title: o.service?.title || o.project?.title || `Pesanan #${o.id.slice(0, 8)}`,
    counterpartyName: o.provider.name,
    amountIdr: o.amountIdr,
    status: o.status,
    deliverableNote: o.deliverableNote,
    deliverableFileId: o.deliverableFileId,
    deliverableSha256: o.deliverableSha256,
    hasCompletionProof: Boolean(o.completionProof),
    completionKeyId: o.completionProof?.keyId ?? null,
    approvedAt: o.approvedAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
  }));

  const mapProvider: OrderWorkspaceItem[] = providerRows.map((o) => ({
    id: o.id,
    orderType: o.orderType,
    title: o.service?.title || o.project?.title || `Pesanan #${o.id.slice(0, 8)}`,
    counterpartyName: o.client.name,
    amountIdr: o.amountIdr,
    status: o.status,
    deliverableNote: o.deliverableNote,
    deliverableFileId: o.deliverableFileId,
    deliverableSha256: o.deliverableSha256,
    hasCompletionProof: Boolean(o.completionProof),
    completionKeyId: o.completionProof?.keyId ?? null,
    approvedAt: o.approvedAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
  }));

  return (
    <PesananWorkspace
      clientOrders={mapClient}
      providerOrders={mapProvider}
    />
  );
}

export const instant = false;
