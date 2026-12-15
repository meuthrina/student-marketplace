import React, { Suspense } from 'react';
import { daftarProyekPublik } from '@/lib/layanan/projects';
import { mockProjects } from '@/lib/mockData';
import KartuKurs from '@/components/features/projects/KartuKurs';
import { ProjectsCatalogClient } from '@/components/features/projects/ProjectsCatalogClient';
import { PostProjectHeaderButton } from '@/components/features/projects/PostProjectHeaderButton';
import type { Project } from '@/types';

/**
 * ProjectsPage (/cari-proyek & /projects) — Bursa Proyek & Open Brief
 *
 * Mempertahankan penuh arsitektur Next.js 16 Cache Components (`daftarProyekPublik()` + tag `"projects"`),
 * stempel waktu `Data diambil pukul {pukul} WIB`, serta streaming `<KartuKurs />` di dalam `<Suspense>`.
 * Dilengkapi tombol menonjol `+ Posting Proyek` di bagian kanan header halaman.
 */
interface ProjectsPageProps {
  searchParams?: Promise<{
    q?: string;
    category?: string;
    campusOnly?: string;
    scope?: string;
  }>;
}

async function ProjectsCatalogSection({
  allProjects,
  searchParams,
}: {
  allProjects: Project[];
  searchParams?: Promise<{
    q?: string;
    category?: string;
    campusOnly?: string;
    scope?: string;
  }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const scopeRaw = resolved.scope?.toUpperCase();
  const initialScope: 'Semua' | 'Umum' | 'Internal' =
    scopeRaw === 'UP' || resolved.campusOnly === 'true'
      ? 'Internal'
      : scopeRaw === 'PUBLIC'
      ? 'Umum'
      : 'Semua';

  return (
    <ProjectsCatalogClient
      projects={allProjects.length > 0 ? allProjects : mockProjects}
      initialQuery={resolved.q || ''}
      initialScope={initialScope}
      initialCategory={resolved.category || ''}
    />
  );
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const { projects, diambilPada } = await daftarProyekPublik();
  const pukul = new Date(diambilPada).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
  });

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* Header + Prominent "+ Posting Proyek" CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#E05A47]">
            Bursa Proyek &amp; Open Brief
          </span>
          <h1 className="font-editorial text-[40px] sm:text-[50px] leading-tight text-[#141416] mt-1">
            Cari Proyek{' '}
            <span className="italic text-[#52525B]">
              atau Posting Kebutuhan
            </span>
          </h1>
          <p className="text-[12px] font-medium text-[#78716C] mt-1.5">
            Data diambil pukul {pukul} WIB
          </p>
        </div>

        <PostProjectHeaderButton />
      </div>

      {/* Kartu Kurs Referensi USD/IDR (Streaming Suspense Boundary Modul 9) */}
      <Suspense
        fallback={
          <div className="neu-surface rounded-2xl px-4 py-2.5 text-[12.5px] text-[#78716C] animate-pulse">
            Memuat kurs referensi USD/IDR...
          </div>
        }
      >
        <KartuKurs />
      </Suspense>

      {/* Katalog Proyek dengan Filter Terpadu */}
      <Suspense
        fallback={
          <div className="neu-surface rounded-[24px] p-12 text-center text-sm text-[#78716C]">
            Memuat katalog proyek dari basis data...
          </div>
        }
      >
        <ProjectsCatalogSection
          allProjects={projects}
          searchParams={searchParams}
        />
      </Suspense>
    </div>
  );
}
