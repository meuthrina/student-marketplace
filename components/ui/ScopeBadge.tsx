import React from 'react';
import { Building2, Globe } from 'lucide-react';
import { ProjectScope } from '@/types';

export interface ScopeBadgeProps {
  /** Cakupan proyek: 'CAMPUS_SPECIFIC' atau 'PUBLIC' */
  scope: ProjectScope;
  /** Nama kampus target jika scope adalah 'CAMPUS_SPECIFIC', misal: "Universitas Pertamina" */
  targetCampus?: string;
  /** Ukuran visual badge: 'sm' untuk kartu/katalog, 'md' untuk detail proyek/modal */
  size?: 'sm' | 'md';
  /** Kustomisasi kelas Tailwind tambahan */
  className?: string;
}

/**
 * ScopeBadge Component — Warm Editorial Soft-Neumorphism Design System
 *
 * Indikator visual cakupan aksesibilitas proyek:
 * - CAMPUS_SPECIFIC: Cobalt pill (`#DBEAFE` / `#2563EB`) — Khusus Internal Kampus
 * - PUBLIC: Emerald pill (`#E6F7F1` / `#0F9D6E`) — Terbuka Umum
 */
export const ScopeBadge: React.FC<ScopeBadgeProps> = ({
  scope,
  targetCampus,
  size = 'sm',
  className = '',
}) => {
  const isCampusSpecific = scope === 'CAMPUS_SPECIFIC';

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1 text-[11px] gap-1.5'
      : 'px-3.5 py-1.5 text-[12.5px] gap-2';

  const displayLabel = isCampusSpecific
    ? `Khusus Internal Kampus ${targetCampus || 'Universitas Pertamina'}`
    : 'Terbuka Umum';

  return (
    <span
      role="status"
      title={displayLabel}
      aria-label={`Cakupan Proyek: ${displayLabel}`}
      className={`inline-flex max-w-full min-w-0 items-center font-semibold rounded-full overflow-hidden transition-colors select-none ${sizeClasses} ${
        isCampusSpecific
          ? 'bg-[#DBEAFE] text-[#2563EB] border border-[#2563EB]/15'
          : 'bg-[#E6F7F1] text-[#0F9D6E] border border-[#0F9D6E]/15'
      } ${className}`}
    >
      {isCampusSpecific ? (
        <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}

      <span className="min-w-0 truncate">{displayLabel}</span>
    </span>
  );
};

export default ScopeBadge;
