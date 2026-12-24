import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Globe, Building2, Search, ArrowRight, ShieldCheck } from 'lucide-react';
import { listProjects } from '@/lib/dal/proyek';

export const metadata: Metadata = {
  title: 'Papan Proyek Terbuka | Studance',
  description:
    'Temukan kebutuhan proyek nyata (Terbuka Umum & Internal Kampus) dengan deposit Proteksi Dana.',
};


const CATEGORIES = [
  'Web Development',
  'UI/UX Design',
  'Mobile Apps',
  'Data & AI',
  'Graphic Design',
  'Writing & Translation',
  'Video & Audio',
];

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface CariProyekPageProps {
  searchParams?: Promise<{
    q?: string;
    kategori?: string;
    visibilitas?: string;
    page?: string;
  }>;
}

export default async function CariProyekPage({ searchParams }: CariProyekPageProps) {
  const sp = searchParams ? await searchParams : {};
  const vis =
    sp.visibilitas === 'PUBLIC' || sp.visibilitas === 'CAMPUS_ONLY'
      ? sp.visibilitas
      : undefined;

  const result = await listProjects({
    q: sp.q || undefined,
    kategori: sp.kategori || undefined,
    visibilitas: vis,
    page: sp.page ? Number(sp.page) : 1,
    limit: 12,
  }).catch(() => ({
    data: [],
    meta: { page: 1, limit: 12, totalItems: 0, totalPages: 1 },
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            Papan Proyek &amp; Sealed Proposal Vault
          </span>
          <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416] mt-0.5">
            Cari Proyek Terbuka
          </h1>
        </div>
        <Link
          href="/posting-proyek"
          className="px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold self-start sm:self-auto"
        >
          Posting Proyek Baru
        </Link>
      </div>

      {/* Filter Bar */}
      <form
        method="GET"
        action="/cari-proyek"
        className="neu-surface rounded-3xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <div className="lg:col-span-2">
          <label htmlFor="proj-q" className="text-[11.5px] font-semibold text-[#52525B] block mb-1">
            Kata Kunci
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="proj-q"
              name="q"
              type="text"
              defaultValue={sp.q ?? ''}
              placeholder="Misal: Inventaris Lab, Website UMKM..."
              className="w-full neu-inset rounded-2xl pl-9 pr-4 py-2.5 text-[13.5px] outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="proj-cat"
            className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
          >
            Kategori
          </label>
          <select
            id="proj-cat"
            name="kategori"
            defaultValue={sp.kategori ?? ''}
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] outline-none"
          >
            <option value="">Semua Kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="proj-vis"
            className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
          >
            Visibilitas
          </label>
          <select
            id="proj-vis"
            name="visibilitas"
            defaultValue={sp.visibilitas ?? ''}
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] outline-none"
          >
            <option value="">Semua Jangkauan</option>
            <option value="PUBLIC">Terbuka Umum</option>
            <option value="CAMPUS_ONLY">Internal Kampus</option>
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
          >
            Terapkan
          </button>
          <Link
            href="/cari-proyek"
            className="py-2.5 px-4 rounded-full bg-[#EFECE6] text-[#141416] text-[13px] font-semibold"
          >
            Reset
          </Link>
        </div>
      </form>

      <p className="text-[13px] text-[#52525B]">
        Menampilkan <strong className="text-[#141416]">{result.data.length}</strong> dari{' '}
        <strong className="text-[#141416]">{result.meta.totalItems}</strong> proyek terbuka.
      </p>

      {result.data.length === 0 ? (
        <div className="neu-surface rounded-3xl p-10 text-center space-y-2">
          <p className="font-semibold text-[#141416]">Tidak ada proyek yang sesuai filter.</p>
          <p className="text-[13.5px] text-[#52525B]">
            Ubah kata kunci atau posting proyek baru untuk menjangkau mahasiswa terverifikasi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {result.data.map((project) => (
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
                      <Building2 className="w-3 h-3" /> {project.targetCampusDomain || 'Internal Kampus'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11px] font-semibold">
                      <Globe className="w-3 h-3" /> Terbuka Umum
                    </span>
                  )}
                </div>

                <h2 className="font-semibold text-[16px] text-[#141416] leading-snug line-clamp-2">
                  {project.title}
                </h2>

                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#52525B]">
                  <span className="inline-flex items-center gap-1 text-[#0F9D6E] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Deposit: {project.depositStatus}
                  </span>
                  <span>· {project.proposalCount} proposal</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#141416]/8 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-[#78716C] block">Anggaran</span>
                  <span className="font-bold text-[15px] text-[#141416] tabular-nums">
                    {formatIdr(project.budgetIdr)}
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
    </div>
  );
}

export const instant = false;
