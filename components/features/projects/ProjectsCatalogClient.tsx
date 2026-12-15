'use client';

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Project } from '@/types';
import { ProjectCard } from './ProjectCard';

export interface ProjectsCatalogClientProps {
  projects: Project[];
  initialQuery?: string;
  initialScope?: 'Semua' | 'Umum' | 'Internal';
  initialCategory?: string;
}

export const ProjectsCatalogClient: React.FC<ProjectsCatalogClientProps> = ({
  projects,
  initialQuery = '',
  initialScope = 'Semua',
  initialCategory = '',
}) => {
  const [search, setSearch] = useState(initialQuery);
  const [visFilter, setVisFilter] = useState<'Semua' | 'Umum' | 'Internal'>(
    initialScope
  );
  const [sort, setSort] = useState<'newest' | 'budget-desc'>('newest');

  const filtered = useMemo(() => {
    let list = projects.filter((p) => {
      if (
        initialCategory &&
        initialCategory !== 'Semua' &&
        p.category !== initialCategory
      ) {
        return false;
      }
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        `${p.title} ${p.description} ${p.clientName} ${p.category} ${p.targetCampus ?? ''} ${(p.skills ?? []).join(' ')}`
          .toLowerCase()
          .includes(q);
      const isInternal = Boolean(
        p.isCampusOnly || p.scope === 'CAMPUS_SPECIFIC'
      );
      const matchVis =
        visFilter === 'Semua' ||
        (visFilter === 'Umum' && !isInternal) ||
        (visFilter === 'Internal' && isInternal);
      return matchSearch && matchVis;
    });

    if (sort === 'budget-desc') {
      list = [...list].sort((a, b) => b.budget - a.budget);
    }
    return list;
  }, [projects, search, visFilter, sort, initialCategory]);

  return (
    <div>
      {/* Integrated Filter Bar */}
      <div className="neu-surface rounded-[24px] p-4 mb-7 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="neu-inset rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 flex-1">
          <Search className="w-4 h-4 text-[#78716C] shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cari proyek atau open brief"
            placeholder="Cari proyek riset, desain, kepanitiaan, web, atau kampus..."
            className="w-full bg-transparent outline-none text-[14px] text-[#141416] placeholder:text-[#78716C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="neu-inset p-1 rounded-xl inline-flex gap-1">
            {(['Semua', 'Umum', 'Internal'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVisFilter(v)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold transition-all ${
                  visFilter === v
                    ? 'bg-white text-[#141416] shadow-sm'
                    : 'text-[#52525B]'
                }`}
              >
                {v === 'Umum'
                  ? 'Terbuka Umum'
                  : v === 'Internal'
                  ? 'Internal Kampus'
                  : 'Semua'}
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as 'newest' | 'budget-desc')
            }
            aria-label="Urutkan Proyek"
            className="neu-inset rounded-xl px-3 py-2 text-[12.5px] font-semibold text-[#141416] outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="budget-desc">Budget Tertinggi</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="neu-inset rounded-3xl p-12 text-center">
          <p className="font-editorial text-[28px] text-[#141416]">
            Belum ada proyek yang cocok
          </p>
          <p className="text-[14px] text-[#52525B] mt-1">
            Coba ubah filter visibilitas atau kata kunci pencarianmu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((prj) => (
            <ProjectCard key={prj.id} project={prj} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectsCatalogClient;
