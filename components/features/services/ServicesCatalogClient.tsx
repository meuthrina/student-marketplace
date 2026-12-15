'use client';

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ServiceOffering } from '@/types';
import { ServiceCard } from './ServiceCard';

export interface ServicesCatalogClientProps {
  services: ServiceOffering[];
  initialQuery?: string;
  initialCategory?: string;
}

const CATEGORIES = [
  'Semua',
  'Riset & Kuesioner',
  'Akademik & Penulisan',
  'Desain & Kreatif',
  'Data & Analisis',
  'Teknologi & Web',
  'Dokumentasi & Event',
];

const CAMPUSES = [
  'Semua',
  'Universitas Pertamina',
  'UI',
  'ITB',
  'UGM',
  'ITS',
  'UNPAD',
  'Binus',
];

export const ServicesCatalogClient: React.FC<ServicesCatalogClientProps> = ({
  services,
  initialQuery = '',
  initialCategory = 'Semua',
}) => {
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState(
    CATEGORIES.includes(initialCategory) ? initialCategory : 'Semua'
  );
  const [priceRange, setPriceRange] = useState('Semua');
  const [minRating, setMinRating] = useState('Semua');
  const [maxDuration, setMaxDuration] = useState('Semua');
  const [campus, setCampus] = useState('Semua');

  const filtered = useMemo(() => {
    return services.filter((s) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        `${s.title} ${s.description} ${s.category} ${s.studentName} ${s.campusName} ${s.major ?? ''}`
          .toLowerCase()
          .includes(q);
      const matchCat = category === 'Semua' || s.category === category;
      const matchPrice =
        priceRange === 'Semua' ||
        (priceRange === '<100k' && s.price < 100000) ||
        (priceRange === '100k-300k' &&
          s.price >= 100000 &&
          s.price <= 300000) ||
        (priceRange === '>300k' && s.price > 300000);
      const matchRating =
        minRating === 'Semua' ||
        (minRating === '4.8' && s.rating >= 4.8) ||
        (minRating === '4.9' && s.rating >= 4.9);
      const matchDur =
        maxDuration === 'Semua' ||
        (maxDuration === '2' && s.durationDays <= 2) ||
        (maxDuration === '5' && s.durationDays >= 3 && s.durationDays <= 5);
      const matchCampus = campus === 'Semua' || s.campusName === campus;

      return (
        matchSearch &&
        matchCat &&
        matchPrice &&
        matchRating &&
        matchDur &&
        matchCampus
      );
    });
  }, [
    services,
    search,
    category,
    priceRange,
    minRating,
    maxDuration,
    campus,
  ]);

  return (
    <div>
      {/* Integrated Soft-Neumorphic Filter Bar */}
      <div className="neu-surface rounded-[26px] p-4 sm:p-5 mb-7 space-y-4">
        <div className="neu-inset rounded-2xl px-4 py-2.5 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[#78716C] shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cari jasa mahasiswa"
            placeholder="Cari kuesioner, SPSS, proofreading, pitch deck, fotografer, atau kampus..."
            className="w-full bg-transparent outline-none text-[14px] text-[#141416] placeholder:text-[#78716C]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter Kategori Jasa"
            className="neu-inset rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#141416] outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                Kategori: {c}
              </option>
            ))}
          </select>

          <select
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
            aria-label="Filter Rentang Harga"
            className="neu-inset rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#141416] outline-none"
          >
            <option value="Semua">Harga: Semua</option>
            <option value="<100k">&lt; Rp 100.000</option>
            <option value="100k-300k">Rp 100.000 – Rp 300.000</option>
            <option value=">300k">&gt; Rp 300.000</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            aria-label="Filter Rating"
            className="neu-inset rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#141416] outline-none"
          >
            <option value="Semua">Rating: Semua</option>
            <option value="4.8">Rating 4.8+</option>
            <option value="4.9">Rating 4.9+</option>
          </select>

          <select
            value={maxDuration}
            onChange={(e) => setMaxDuration(e.target.value)}
            aria-label="Filter Durasi Pengerjaan"
            className="neu-inset rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#141416] outline-none"
          >
            <option value="Semua">Durasi: Semua</option>
            <option value="2">≤ 2 Hari</option>
            <option value="5">3–5 Hari</option>
          </select>

          <select
            value={campus}
            onChange={(e) => setCampus(e.target.value)}
            aria-label="Filter Kampus"
            className="neu-inset rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#141416] outline-none col-span-2 sm:col-span-1"
          >
            {CAMPUSES.map((c) => (
              <option key={c} value={c}>
                Kampus: {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#141416]/8 text-[12.5px] text-[#78716C]">
          <span className="tabular-nums">
            Menampilkan {filtered.length} dari {services.length} jasa Verified
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('Semua');
              setPriceRange('Semua');
              setMinRating('Semua');
              setMaxDuration('Semua');
              setCampus('Semua');
            }}
            className="font-semibold text-[#141416] hover:underline"
          >
            Reset Filter
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="neu-inset rounded-3xl p-12 text-center">
          <p className="font-editorial text-[28px] text-[#141416]">
            Belum ada jasa yang cocok
          </p>
          <p className="text-[14px] text-[#52525B] mt-1">
            Coba longgarkan filter atau gunakan kata kunci lain.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((srv) => (
            <ServiceCard key={srv.id} service={srv} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ServicesCatalogClient;
