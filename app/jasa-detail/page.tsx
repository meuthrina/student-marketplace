import React, { Suspense } from 'react';
import { mockServices } from '@/lib/mockData';
import { ServiceDetailClient } from '@/components/features/services/ServiceDetailClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Detail Jasa Mahasiswa | Studance',
  description:
    'Rincian layanan mahasiswa aktif terverifikasi .ac.id dengan Request Scope pra-checkout dan perlindungan Escrow.',
};

interface JasaDetailPageProps {
  searchParams?: Promise<{ id?: string }>;
}

async function JasaDetailLoader({ searchParams }: JasaDetailPageProps) {
  const resolved = searchParams ? await searchParams : {};
  const target =
    mockServices.find((s) => s.id === resolved.id) || mockServices[0];
  return <ServiceDetailClient service={target} />;
}

/**
 * Rute /jasa-detail — Mendukung parameter query `?id=...` sesuai referensi Canvas
 */
export default function JasaDetailPage({ searchParams }: JasaDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#78716C]">
          Memuat detail jasa mahasiswa...
        </div>
      }
    >
      <JasaDetailLoader searchParams={searchParams} />
    </Suspense>
  );
}
