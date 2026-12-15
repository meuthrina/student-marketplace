import React from 'react';
import { BadgeCheck } from 'lucide-react';

export type VerifiedBadgeSize = 'sm' | 'md';

export interface VerifiedBadgeProps {
  /** Domain atau nama kampus terverifikasi (opsional), misal: "universitaspertamina.ac.id" */
  campusDomain?: string;
  /** Ukuran visual badge: 'sm' untuk kartu/katalog, 'md' untuk detail proyek/profil */
  size?: VerifiedBadgeSize;
  /** Kustomisasi kelas Tailwind tambahan */
  className?: string;
  /** Teks label (default: "Verified .ac.id") */
  label?: string;
}

/**
 * VerifiedBadge Component — Warm Editorial Soft-Neumorphism Design System
 *
 * Indikator visual resmi identitas mahasiswa aktif terverifikasi kampus (.ac.id / KTM):
 * - Background: #E6F7F1 (Soft Emerald)
 * - Teks & Ikon: #0F9D6E (Studance Verified Emerald)
 * - Border: #0F9D6E/15
 */
export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  campusDomain,
  size = 'sm',
  className = '',
  label = 'Verified .ac.id',
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1 text-[11.5px] gap-1'
      : 'px-3.5 py-1.5 text-[12.5px] gap-1.5';

  const iconSizes = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  const fullLabel = campusDomain ? `${label} (${campusDomain})` : label;

  return (
    <span
      role="status"
      aria-label="Mahasiswa Terverifikasi"
      title={fullLabel}
      className={`inline-flex max-w-full min-w-0 items-center font-semibold rounded-full bg-[#E6F7F1] text-[#0F9D6E] border border-[#0F9D6E]/15 transition-colors select-none ${sizeClasses} ${className}`}
    >
      <BadgeCheck className={`${iconSizes} shrink-0 text-[#0F9D6E]`} aria-hidden="true" />

      <span className="min-w-0 truncate">
        {label}
        {campusDomain && (
          <span className="ml-1 font-medium opacity-85">({campusDomain})</span>
        )}
      </span>
    </span>
  );
};

export default VerifiedBadge;
