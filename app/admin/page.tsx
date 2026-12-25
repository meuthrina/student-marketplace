import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { AuthGuardError, requireRole } from '@/lib/auth/guards';
import {
  listDisputeTickets,
  listPendingKtmVerifications,
  listSigningKeys,
} from '@/lib/dal/admin';
import { db } from '@/lib/db';
import { AdminClient } from '@/app/admin/AdminClient';

export const metadata: Metadata = {
  title: 'Panel Administrator | Studance',
};

export default async function AdminPage() {
  try {
    await requireRole('ADMIN');
  } catch (error) {
    if (error instanceof AuthGuardError && error.status === 401) {
      redirect('/masuk?notice=Silakan+masuk+sebagai+Administrator.');
    }
    redirect('/');
  }

  const [ktmRows, disputeRows, serviceRows, projectRows, signingKeyRows] =
    await Promise.all([
      listPendingKtmVerifications(),
      listDisputeTickets(),
      db.service.findMany({
        take: 25,
        orderBy: { createdAt: 'desc' },
        include: { provider: { select: { name: true } } },
      }),
      db.project.findMany({
        take: 25,
        orderBy: { createdAt: 'desc' },
        include: { client: { select: { name: true } } },
      }),
      listSigningKeys(),
    ]);

  return (
    <AdminClient
      initialKtmQueue={ktmRows.map((r) => ({
        id: r.id,
        userName: r.user.name,
        userEmail: r.user.email,
        campusName: r.campusName,
        campusDomain: r.campusDomain,
        nim: r.nim,
        ktmFileId: r.ktmFile?.id ?? null,
        createdAt: r.createdAt.toISOString(),
      }))}
      initialDisputes={disputeRows.map((d) => ({
        id: d.id,
        orderId: d.order.id,
        orderType: d.order.orderType,
        amountIdr: d.order.amountIdr,
        openedByName: d.openedBy.name,
        reason: d.reason,
        status: d.status,
        createdAt: d.createdAt.toISOString(),
      }))}
      initialListings={[
        ...serviceRows.map((s) => ({
          id: s.id,
          listingType: 'SERVICE' as const,
          title: s.title,
          category: s.category,
          ownerName: s.provider.name,
          status: s.status,
        })),
        ...projectRows.map((p) => ({
          id: p.id,
          listingType: 'PROJECT' as const,
          title: p.title,
          category: p.category,
          ownerName: p.client.name,
          status: p.status,
        })),
      ]}
      initialSigningKeys={signingKeyRows.map((k) => ({
        keyId: k.keyId,
        status: k.status,
        fingerprintSha256: k.fingerprintSha256,
        createdAt: k.createdAt.toISOString(),
        deactivatedAt: k.deactivatedAt ? k.deactivatedAt.toISOString() : null,
        revokedSince: k.revokedSince ? k.revokedSince.toISOString() : null,
        revokedAt: k.revokedAt ? k.revokedAt.toISOString() : null,
        revocationReason: k.revocationReason,
      }))}
    />
  );
}

export const instant = false;
