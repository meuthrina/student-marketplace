'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Store, Briefcase, GraduationCap, Globe, Building2 } from 'lucide-react';

export interface HomeServiceItem {
  id: string;
  title: string;
  category: string;
  startingPriceIdr: number;
  providerName: string;
  providerCampus: string | null;
  providerAvailable: boolean;
}

export interface HomeProjectItem {
  id: string;
  title: string;
  category: string;
  budgetIdr: number;
  deadlineAt: string;
  visibility: 'PUBLIC' | 'CAMPUS_ONLY';
  targetCampusDomain: string | null;
  clientName: string;
  proposalCount: number;
  depositStatus: string;
}

export interface HomeClientCatalogProps {
  services: HomeServiceItem[];
  projects: HomeProjectItem[];
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * HomeClientCatalog — Sorotan Katalog Jasa & Papan Proyek terpisah (tanpa mockData).
 */
export const HomeClientCatalog: React.FC<HomeClientCatalogProps> = ({
  services,
  projects,
}) => {
  const [activeTab, setActiveTab] = useState<'JASA' | 'PROYEK'>('JASA');

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
            Sorotan Platform
          </span>
          <h2 className="font-editorial text-[34px] sm:text-[40px] leading-tight text-[#141416] mt-0.5">
            {activeTab === 'JASA' ? 'Layanan Mahasiswa Terkini' : 'Proyek Terbuka Terbaru'}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Pilih Mekanisme Marketplace"
          className="inline-flex p-1 rounded-full bg-[#EFECE6] border border-[#141416]/5 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'JASA'}
            onClick={() => setActiveTab('JASA')}
            className={`px-4 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'JASA'
                ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
                : 'text-[#52525B] hover:text-[#141416]'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Katalog Jasa</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'PROYEK'}
            onClick={() => setActiveTab('PROYEK')}
            className={`px-4 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'PROYEK'
                ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
                : 'text-[#52525B] hover:text-[#141416]'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Papan Proyek</span>
          </button>
        </div>
      </div>

      {activeTab === 'JASA' ? (
        <div className="space-y-5">
          {services.length === 0 ? (
            <div className="neu-surface rounded-3xl p-8 text-center text-[14px] text-[#52525B]">
              Belum ada layanan jasa aktif yang dipublikasikan.{' '}
              <Link href="/buka-jasa" className="font-semibold text-[#141416] underline">
                Buka Jasa Pertama
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((service) => (
                <Link
                  key={service.id}
                  href={`/cari-jasa/${service.id}`}
                  className="neu-surface rounded-3xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[11px] font-semibold">
                        {service.category}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          service.providerAvailable
                            ? 'bg-[#E6F7F1] text-[#0F9D6E]'
                            : 'bg-[#FEE2E2] text-[#E05A47]'
                        }`}
                      >
                        {service.providerAvailable ? 'Aktif' : 'Sibuk'}
                      </span>
                    </div>

                    <h3 className="font-semibold text-[16px] text-[#141416] leading-snug line-clamp-2">
                      {service.title}
                    </h3>

                    <p className="text-[12.5px] text-[#52525B] inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#0F9D6E] shrink-0" />
                      <span className="truncate">
                        {service.providerName}
                        {service.providerCampus ? ` · ${service.providerCampus}` : ''}
                      </span>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#141416]/8 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#78716C] block">Mulai dari</span>
                      <span className="font-bold text-[15px] text-[#141416] tabular-nums">
                        {formatIdr(service.startingPriceIdr)}
                      </span>
                    </div>
                    <span className="text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1">
                      Detail <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="text-right">
            <Link
              href="/cari-jasa"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#141416] hover:underline"
            >
              Lihat semua katalog jasa <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {projects.length === 0 ? (
            <div className="neu-surface rounded-3xl p-8 text-center text-[14px] text-[#52525B]">
              Belum ada proyek terbuka saat ini.{' '}
              <Link href="/posting-proyek" className="font-semibold text-[#141416] underline">
                Posting Proyek Baru
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/cari-proyek/${project.id}`}
                  className="neu-surface rounded-3xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[11px] font-semibold">
                        {project.category}
                      </span>
                      {project.visibility === 'CAMPUS_ONLY' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[11px] font-semibold">
                          <Building2 className="w-3 h-3" /> Internal Kampus
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11px] font-semibold">
                          <Globe className="w-3 h-3" /> Terbuka Umum
                        </span>
                      )}
                    </div>

                    <h3 className="font-semibold text-[16px] text-[#141416] leading-snug line-clamp-2">
                      {project.title}
                    </h3>

                    <p className="text-[12.5px] text-[#52525B]">
                      Klien: <strong className="text-[#141416]">{project.clientName}</strong> ·{' '}
                      {project.proposalCount} proposal masuk
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#141416]/8 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#78716C] block">Anggaran</span>
                      <span className="font-bold text-[15px] text-[#141416] tabular-nums">
                        {formatIdr(project.budgetIdr)}
                      </span>
                    </div>
                    <span className="text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1">
                      Lihat <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="text-right">
            <Link
              href="/cari-proyek"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#141416] hover:underline"
            >
              Lihat semua proyek terbuka <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default HomeClientCatalog;
