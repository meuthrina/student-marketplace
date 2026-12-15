import React from 'react';
import Link from 'next/link';
import { Project } from '@/types';
import { ScopeBadge } from '@/components/ui/ScopeBadge';

interface ProjectCardProps {
  project: Project;
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

function formatDeadlineBadge(dateStr: string): string {
  try {
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return dateStr;
    const diffMs = target.getTime() - Date.now();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays > 0 && diffDays <= 30) {
      return `${diffDays} hari lagi`;
    }
    return target.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * ProjectCard Component — Warm Soft-Neumorphism Open Brief Card
 *
 * Menampilkan pill Open Brief, ScopeBadge (Terbuka Umum / Khusus Internal Kampus),
 * tenggat waktu, judul editorial, deskripsi ringkas, kategori/skill, jumlah proposal masuk,
 * anggaran penuh Rupiah (`tabular-nums`), dan tombol `Lihat Brief →`.
 */
export const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const proposalsCount = project.bidsCount ?? 0;

  return (
    <Link
      href={`/cari-proyek/${project.id}`}
      className="neu-card rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141416]"
    >
      <div>
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          <span className="px-2.5 py-1 rounded-full bg-[#141416] text-[#F7F6F2] text-[11px] font-semibold">
            Open Brief
          </span>
          <ScopeBadge
            scope={project.scope}
            targetCampus={project.targetCampus}
            size="sm"
          />
          <span className="px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[11px] font-semibold">
            {formatDeadlineBadge(project.deadline)}
          </span>
        </div>

        <h3 className="text-[17.5px] font-semibold leading-snug tracking-[-0.02em] text-[#141416] group-hover:text-[#E05A47] transition-colors line-clamp-2">
          {project.title}
        </h3>
        <p className="text-[13.5px] text-[#52525B] mt-2 line-clamp-2 leading-relaxed">
          {project.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#78716C]">
          <span>
            <strong className="text-[#141416]">Kategori:</strong>{' '}
            {project.category}
          </span>
          <span>•</span>
          <span className="text-[#0F9D6E] font-semibold tabular-nums">
            {proposalsCount} proposal masuk
          </span>
        </div>
      </div>

      <div className="pt-4 border-t border-[#141416]/8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] text-[#78716C] block">
            {project.clientName}
          </span>
          <span className="text-[15.5px] font-bold text-[#141416] tabular-nums">
            Budget {formatIDR(project.budget)}
          </span>
        </div>
        <span className="px-4 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[12.5px] font-semibold group-hover:bg-[#27272A] transition-colors">
          Lihat Brief →
        </span>
      </div>
    </Link>
  );
};

export default ProjectCard;
