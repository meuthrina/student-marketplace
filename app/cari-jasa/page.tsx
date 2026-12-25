import React, { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GraduationCap, Search, ArrowRight } from 'lucide-react';
import { getCachedPublicServices } from '@/lib/dal/jasa-cache';

export const metadata: Metadata = {
  title: 'Cari Jasa Mahasiswa | Studance',
  description:
    'Temukan paket layanan terverifikasi dari mahasiswa aktif lintas program studi dalam mata uang Rupiah (IDR).',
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

// Skeleton ringan untuk daftar kartu katalog saat data cache dimuat
function CatalogGridSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Memuat daftar jasa">
      <div className="h-5 w-52 rounded-full bg-[#EFECE6]" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-52 rounded-3xl bg-[#EFECE6]" />
        ))}
      </div>
    </div>
  );
}

// Komponen Server khusus yang membaca katalog jasa publik melalui cache tag `katalog-jasa`
async function CatalogResults({
  q,
  kategori,
  hargaMin,
  hargaMax,
  page,
}: {
  q?: string;
  kategori?: string;
  hargaMin?: number;
  hargaMax?: number;
  page: number;
}) {
  const result = await getCachedPublicServices({
    q,
    kategori,
    hargaMin,
    hargaMax,
    page,
    limit: 12,
  }).catch(() => ({
    data: [],
    meta: { page: 1, limit: 12, totalItems: 0, totalPages: 1 },
  }));

  return (
    <>
      <p className="text-[13px] text-[#52525B]">
        Menampilkan <strong className="text-[#141416]">{result.data.length}</strong> dari{' '}
        <strong className="text-[#141416]">{result.meta.totalItems}</strong> layanan jasa aktif.
      </p>

      {result.data.length === 0 ? (
        <div className="neu-surface rounded-3xl p-10 text-center space-y-3">
          <p className="font-semibold text-[#141416]">Tidak ada layanan yang cocok.</p>
          <p className="text-[13.5px] text-[#52525B]">
            Coba ubah filter pencarian atau reset untuk melihat seluruh katalog jasa aktif.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              href="/cari-jasa"
              className="px-5 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
            >
              Reset Filter
            </Link>
            <Link
              href="/buka-jasa"
              className="px-5 py-2 rounded-full bg-[#EFECE6] text-[#141416] text-[13px] font-semibold"
            >
              Buka Jasa Saya
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {result.data.map((service) => (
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

                <h2 className="font-semibold text-[16px] text-[#141416] leading-snug line-clamp-2">
                  {service.title}
                </h2>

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
    </>
  );
}

export interface CariJasaPageProps {
  searchParams?: Promise<{
    q?: string;
    kategori?: string;
    hargaMin?: string;
    hargaMax?: string;
    page?: string;
  }>;
}

export default async function CariJasaPage({ searchParams }: CariJasaPageProps) {
  const sp = searchParams ? await searchParams : {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
            Katalog Layanan Mahasiswa
          </span>
          <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416] mt-0.5">
            Cari Jasa Terverifikasi
          </h1>
        </div>
        <Link
          href="/buka-jasa"
          className="px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold self-start sm:self-auto"
        >
          Buka Jasa Saya
        </Link>
      </div>

      {/* Filter Bar (Server GET Form) */}
      <form
        method="GET"
        action="/cari-jasa"
        className="neu-surface rounded-3xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <div className="lg:col-span-2">
          <label htmlFor="filter-q" className="text-[11.5px] font-semibold text-[#52525B] block mb-1">
            Kata Kunci
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="filter-q"
              name="q"
              type="text"
              defaultValue={sp.q ?? ''}
              placeholder="Misal: UI/UX, Next.js, logo..."
              className="w-full neu-inset rounded-2xl pl-9 pr-4 py-2.5 text-[13.5px] text-[#141416] outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-kategori"
            className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
          >
            Kategori
          </label>
          <select
            id="filter-kategori"
            name="kategori"
            defaultValue={sp.kategori ?? ''}
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] text-[#141416] outline-none"
          >
            <option value="">Semua Kategori</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-harga-max"
            className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
          >
            Harga Maks. (IDR)
          </label>
          <input
            id="filter-harga-max"
            name="hargaMax"
            type="number"
            min={10000}
            step={10000}
            defaultValue={sp.hargaMax ?? ''}
            placeholder="Misal: 1000000"
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] text-[#141416] tabular-nums outline-none"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13px] font-semibold transition-colors"
          >
            Terapkan
          </button>
          <Link
            href="/cari-jasa"
            className="py-2.5 px-4 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[13px] font-semibold"
          >
            Reset
          </Link>
        </div>
      </form>

      <Suspense fallback={<CatalogGridSkeleton />}>
        <CatalogResults
          q={sp.q || undefined}
          kategori={sp.kategori || undefined}
          hargaMin={sp.hargaMin ? Number(sp.hargaMin) : undefined}
          hargaMax={sp.hargaMax ? Number(sp.hargaMax) : undefined}
          page={sp.page ? Number(sp.page) : 1}
        />
      </Suspense>
    </div>
  );
}

export const instant = false;
