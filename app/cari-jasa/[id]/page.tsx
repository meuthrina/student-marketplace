import React from 'react';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { getServiceById } from '@/lib/dal/jasa';
import { auth } from '@/lib/auth/index';
import { ServiceDetailClient } from '@/components/features/services/ServiceDetailClient';

export const metadata: Metadata = {
  title: 'Detail Layanan Jasa | Studance',
};


export default async function DetailJasaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let service;
  try {
    service = await getServiceById(id);
  } catch {
    notFound();
  }

  let currentUserId: string | null = null;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    currentUserId = session?.user?.id ?? null;
  } catch {
    currentUserId = null;
  }

  return (
    <ServiceDetailClient
      service={{
        id: service.id,
        title: service.title,
        category: service.category,
        description: service.description,
        status: service.status,
        providerId: service.providerId,
        providerName: service.providerName,
        providerCampus: service.providerCampus,
        providerAvailable: service.providerAvailable,
        providerHeadline: service.providerHeadline,
        packages: service.packages.map((p) => ({
          id: p.id,
          tier: p.tier,
          name: p.name,
          description: p.description,
          priceIdr: p.priceIdr,
          deliveryDays: p.deliveryDays,
          maxRevisions: p.maxRevisions,
        })),
      }}
      currentUserId={currentUserId}
    />
  );
}

export const instant = false;
