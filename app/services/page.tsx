import React, { Suspense } from 'react';
import { mockServices } from '@/lib/mockData';
import { ServicesCatalogClient } from '@/components/features/services/ServicesCatalogClient';

interface ServicesPageProps {
  searchParams?: Promise<{ cat?: string; q?: string }>;
}

async function ServicesCatalogLoader({ searchParams }: ServicesPageProps) {
  const resolved = searchParams ? await searchParams : {};
  return (
    <ServicesCatalogClient
      services={mockServices}
      initialQuery={resolved.q || ''}
      initialCategory={resolved.cat || 'Semua'}
    />
  );
}

/**
 * ServicesPage (/cari-jasa & /services) — Katalog Jasa Mahasiswa Lintas Prodi
 */
export default function ServicesPage({ searchParams }: ServicesPageProps) {
  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20">
      <div className="mb-7">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Katalog Jasa Mahasiswa
        </span>
        <h1 className="font-editorial text-[40px] sm:text-[50px] leading-tight text-[#141416] mt-1">
          Cari Jasa <span className="italic text-[#52525B]">Sesuai Kebutuhanmu</span>
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="neu-surface rounded-[26px] p-8 text-center text-sm text-[#78716C]">
            Memuat katalog jasa mahasiswa...
          </div>
        }
      >
        <ServicesCatalogLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
