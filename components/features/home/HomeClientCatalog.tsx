'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Project, ServiceOffering } from '@/types';
import { HeroSection } from '@/components/features/home/HeroSection';
import { ServiceCard } from '@/components/features/services/ServiceCard';
import { ProjectCard } from '@/components/features/projects/ProjectCard';
import { mockProjects, mockServices } from '@/lib/mockData';

export interface HomeClientCatalogProps {
  initialProjects?: Project[];
  initialServices?: ServiceOffering[];
}

/**
 * HomeClientCatalog — Beranda Editorial Studance (Canvas Reference)
 *
 * Struktur:
 * 1. HeroSection (Editorial 3D Orbs + Rotating Verified Stamp + 3 Pilar Keamanan)
 * 2. Talenta Baru Lintas Prodi — Preview 6 Kartu Jasa Populer
 * 3. Bursa Proyek Terbaru — Preview 4 Open Brief dari PostgreSQL (fallback mockProjects bila DB kosong)
 */
export function HomeClientCatalog({
  initialProjects,
  initialServices,
}: HomeClientCatalogProps) {
  const services =
    initialServices && initialServices.length > 0
      ? initialServices
      : mockServices;

  const projects =
    initialProjects && initialProjects.length > 0
      ? initialProjects
      : mockProjects;

  return (
    <div className="w-full">
      {/* 1. Editorial 3D Hero */}
      <HeroSection />

      {/* 2. Section: Talenta Baru (Preview Jasa Populer Lintas Prodi) */}
      <section
        aria-label="Talenta Baru Lintas Prodi"
        className="max-w-7xl mx-auto px-4 sm:px-6 py-12"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
              Talenta Baru Lintas Prodi
            </span>
            <h2 className="font-editorial text-[36px] sm:text-[44px] leading-tight text-[#141416] mt-1">
              Jasa Mahasiswa{' '}
              <span className="italic text-[#52525B]">Siap Dipesan</span>
            </h2>
          </div>
          <Link
            href="/cari-jasa"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#141416] hover:text-[#E05A47] transition-colors"
          >
            <span>Lihat Semua Jasa</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.slice(0, 6).map((srv) => (
            <ServiceCard key={srv.id} service={srv} />
          ))}
        </div>
      </section>

      {/* 3. Section: Bursa Proyek Terbaru */}
      <section
        aria-label="Bursa Proyek Terbaru"
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#E05A47]">
              Bursa Proyek Terbaru
            </span>
            <h2 className="font-editorial text-[36px] sm:text-[44px] leading-tight text-[#141416] mt-1">
              Open Brief{' '}
              <span className="italic text-[#52525B]">Siap Dilamar</span>
            </h2>
          </div>
          <Link
            href="/cari-proyek"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#141416] hover:text-[#E05A47] transition-colors"
          >
            <span>Lihat Semua Proyek</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {projects.slice(0, 4).map((prj) => (
            <ProjectCard key={prj.id} project={prj} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomeClientCatalog;
