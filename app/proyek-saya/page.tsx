import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth/guards';
import { db } from '@/lib/db';
import { ProyekSayaClient } from '@/components/features/projects/ProyekSayaClient';

export const metadata: Metadata = {
  title: 'Proyek Saya | Studance',
};


export default async function ProyekSayaPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+mengelola+proyek+kamu.');
  }

  const projects = await db.project.findMany({
    where: { clientId: session.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { proposals: true } },
    },
  });

  return (
    <ProyekSayaClient
      initialProjects={projects.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        description: p.description,
        budgetIdr: p.budgetIdr,
        deadlineAt: p.deadlineAt.toISOString(),
        visibility: p.visibility,
        targetCampusDomain: p.targetCampusDomain,
        status: p.status,
        depositStatus: p.depositStatus,
        proposalCount: p._count.proposals,
      }))}
    />
  );
}

export const instant = false;
