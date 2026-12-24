import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth/guards';
import { db } from '@/lib/db';
import { EtalaseSayaClient } from '@/components/features/services/EtalaseSayaClient';

export const metadata: Metadata = {
  title: 'Etalase Jasa Saya | Studance',
};


export default async function EtalaseSayaPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+mengakses+etalase+jasa.');
  }

  if (session.studentStatus !== 'VERIFIED') {
    redirect('/verifikasi-mahasiswa');
  }

  const services = await db.service.findMany({
    where: { providerId: session.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      packages: { orderBy: { priceIdr: 'asc' } },
    },
  });

  return (
    <EtalaseSayaClient
      initialAvailable={session.isAvailable}
      initialServices={services.map((s) => ({
        id: s.id,
        title: s.title,
        category: s.category,
        description: s.description,
        status: s.status,
        packages: s.packages.map((p) => ({
          id: p.id,
          tier: p.tier,
          name: p.name,
          description: p.description,
          priceIdr: p.priceIdr,
          deliveryDays: p.deliveryDays,
          maxRevisions: p.maxRevisions,
        })),
      }))}
    />
  );
}

export const instant = false;
