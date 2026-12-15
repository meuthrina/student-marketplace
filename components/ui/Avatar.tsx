'use client';

import React, { useState } from 'react';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
export type AvatarTone = 'obsidian' | 'emerald' | 'stone';

export interface AvatarProps {
  /** Inisial pengguna jika foto tidak tersedia (misal: "AP", "RP") */
  initials?: string;
  /** URL foto avatar pengguna */
  src?: string;
  /** Teks alternatif untuk pembaca layar (screen reader) */
  alt?: string;
  /** Ukuran avatar: sm (32px), md (36px–44px), lg (48px), xl (64px) */
  size?: AvatarSize;
  /** Skema warna latar inisial: obsidian (#141416), emerald (#E6F7F1), stone (#EFECE6) */
  tone?: AvatarTone;
  /** Apakah mahasiswa telah terverifikasi kampus (.ac.id) */
  verified?: boolean;
  /** Kelas Tailwind tambahan */
  className?: string;
}

const sizeStyles: Record<
  AvatarSize,
  { container: string; text: string; badge: string; icon: string }
> = {
  sm: {
    container: 'w-8 h-8',
    text: 'text-[11.5px]',
    badge: 'w-3.5 h-3.5 -right-0.5 -bottom-0.5 ring-[1.5px]',
    icon: 'w-2 h-2',
  },
  md: {
    container: 'w-10 h-10',
    text: 'text-[12.5px]',
    badge: 'w-4 h-4 -right-0.5 -bottom-0.5 ring-2',
    icon: 'w-2.5 h-2.5',
  },
  lg: {
    container: 'w-12 h-12',
    text: 'text-[14px]',
    badge: 'w-4.5 h-4.5 right-0 bottom-0 ring-2',
    icon: 'w-2.5 h-2.5',
  },
  xl: {
    container: 'w-16 h-16',
    text: 'text-[20px]',
    badge: 'w-5 h-5 right-0 bottom-0 ring-2',
    icon: 'w-3 h-3',
  },
};

const toneStyles: Record<AvatarTone, string> = {
  obsidian: 'bg-[#141416] text-[#F7F6F2] border border-[#141416]/10',
  emerald: 'bg-[#E6F7F1] text-[#0F9D6E] border border-[#0F9D6E]/15',
  stone: 'bg-[#EFECE6] text-[#141416] border border-[#141416]/10',
};

/**
 * Avatar Component — Warm Editorial Soft-Neumorphism Design System
 *
 * Komponen avatar terstandarisasi untuk mahasiswa, klien, dan admin:
 * - Menampilkan gambar (`src`) dengan fallback otomatis ke inisial nama.
 * - Menggunakan kontras tinggi Obsidian (#141416 / #F7F6F2) atau Emerald (#E6F7F1 / #0F9D6E).
 * - Indikator status Mahasiswa Terverifikasi (.ac.id) dengan lencana Emerald (#0F9D6E).
 */
export const Avatar: React.FC<AvatarProps> = ({
  initials,
  src,
  alt = 'Avatar Pengguna',
  size = 'md',
  tone = 'obsidian',
  verified = false,
  className = '',
}) => {
  const [imageError, setImageError] = useState(false);
  const selectedSize = sizeStyles[size] || sizeStyles.md;
  const selectedTone = toneStyles[tone] || toneStyles.obsidian;

  const displayInitials = initials
    ? initials.trim().slice(0, 2).toUpperCase()
    : alt
    ? alt
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'ST';

  const shouldRenderImage = Boolean(src && !imageError);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full select-none ${selectedSize.container} ${className}`}
    >
      {shouldRenderImage ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          onError={() => setImageError(true)}
          className="h-full w-full rounded-full object-cover border border-[#141416]/10 shadow-xs"
        />
      ) : (
        <div
          aria-label={alt}
          className={`flex h-full w-full items-center justify-center rounded-full font-bold tracking-tight ${selectedTone} ${selectedSize.text}`}
        >
          {displayInitials}
        </div>
      )}

      {/* Indikator Verifikasi Mahasiswa (.ac.id) */}
      {verified && (
        <span
          title="Mahasiswa Terverifikasi .ac.id"
          aria-label="Mahasiswa Terverifikasi"
          className={`absolute flex items-center justify-center rounded-full bg-[#0F9D6E] text-white ring-[#FBF9F5] shadow-xs ${selectedSize.badge}`}
        >
          <svg
            className={`${selectedSize.icon} stroke-current`}
            viewBox="0 0 24 24"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      )}
    </div>
  );
};

export default Avatar;
