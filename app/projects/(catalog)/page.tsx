
import React, { Suspense } from 'react';
import Link from 'next/link';
import { daftarProyekPublik } from '@/lib/layanan/projects';
import KartuKurs from '@/components/features/projects/KartuKurs';
import { ProjectCard } from '@/components/features/projects/ProjectCard';
import { GlassCard } from '@/components/ui/GlassCard';
import { Badge } from '@/components/ui/Badge';
import type { Project } from '@/types';

/**
 * ProjectsPage (React Server Component - Modul 9 Cache Components)
*
* Menampilkan katalog proyek freelance publik dari PostgreSQL melalui
 * fungsi data bersama `daftarProyekPublik()` yang di-cache dengan tag "projects".
 * Bagian penyaringan dinamis (`searchParams`) dibungkus <Suspense> agar tidak memicu blocking-route.
*/
interface ProjectsPageProps {
  searchParams?: Promise<{ q?: string; category?: string; campusOnly?: string; scope?: string }>;
}

interface ProjectsCatalogProps extends ProjectsPageProps {
  allProjects: Project[];
}

async function ProjectsCatalog({ allProjects, searchParams }: ProjectsCatalogProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const currentScope =
    resolvedParams.scope?.toUpperCase() ||
    (resolvedParams.campusOnly === 'true' ? 'UP' : 'ALL');
  const q = resolvedParams.q?.trim().toLowerCase();
  const category = resolvedParams.category?.trim();

  const projects = allProjects.filter((p) => {
    if (category && category !== 'Semua' && p.category !== category) {
      return false;
    }
    if (currentScope === 'UP' && !p.isCampusOnly) {
      return false;
    }
    if (currentScope === 'PUBLIC' && p.isCampusOnly) {
      return false;
    }
    if (q) {
      const inTitle = p.title.toLowerCase().includes(q);
      const inDescription = p.description.toLowerCase().includes(q);
      const inSkills = (p.skills ?? []).some((s) => s.toLowerCase().includes(q));
      if (!inTitle && !inDescription && !inSkills) {
        return false;
      }
    }
    return true;
  });

  const scopeTabs = [
    { label: 'Semua Proyek', value: 'ALL', href: '/projects' },
    { label: 'Eksklusif Universitas Pertamina', value: 'UP', href: '/projects?scope=UP' },
    { label: 'Terbuka Publik', value: 'PUBLIC', href: '/projects?scope=PUBLIC' },
  ];

  return (
    <>
      {/* Quick Filter Scope Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {scopeTabs.map((tab) => {
          const isActive = currentScope === tab.value;
          return (
            <Link
              key={tab.value}
              href={tab.href}
              className={`min-h-[44px] px-4 py-2.5 rounded-full text-xs font-semibold inline-flex items-center justify-center transition-colors ${
                isActive
                  ? 'bg-[#4338CA] text-white shadow-xs'
                  : 'bg-white/80 hover:bg-white text-[#475569] border border-[#D8DDEC]'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Projects Grid (Responsive 1-col mobile, 2-col tablet/desktop) */}
      {projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <GlassCard className="p-8 rounded-[24px] text-center bg-white/70 flex flex-col items-center gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">Tidak ada proyek dengan filter ini</p>
          <Link href="/projects" className="text-xs text-[#4338CA] font-medium hover:underline">
            Lihat semua proyek
          </Link>
        </GlassCard>
      )}
    </>
  );
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const { projects, diambilPada } = await daftarProyekPublik();
  const pukul = new Date(diambilPada).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
  });

  return (
    <main className="w-full min-h-screen bg-[#F0F1FB] py-6 sm:py-8">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
        {/* Page Header */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="default" size="sm" className="min-h-[32px]">
              Katalog Proyek
            </Badge>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0F172A]">
            Eksplorasi Proyek Freelance Mahasiswa
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Temukan berbagai lowongan proyek terverifikasi dari civitas akademika dan klien terpercaya.
          </p>
          <p className="text-xs font-medium text-[#64748B]">
            Data diambil pukul {pukul} WIB
          </p>

          {/* Kartu Kurs Referensi (streaming terpisah dalam Suspense agar tidak menghambat katalog) */}
          <div className="mt-1">
            <Suspense
              fallback={
                <div className="rounded-2xl border border-[#D8DDEC] bg-white/60 px-4 py-3 text-xs sm:text-sm text-[#64748B] animate-pulse">
                  Memuat kurs referensi USD/IDR...
                </div>
              }
            >
              <KartuKurs />
            </Suspense>
          </div>
        </div>

        {/* Content with Suspense */}
        <Suspense
          fallback={
            <div className="w-full text-center py-16 text-sm text-[#78859D]">
              Memuat katalog proyek dari database...
            </div>
          }
        >
          <ProjectsCatalog allProjects={projects} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
