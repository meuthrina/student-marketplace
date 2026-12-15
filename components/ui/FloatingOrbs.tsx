import React from 'react';
import { BadgeCheck } from 'lucide-react';

export type OrbTheme = 'emerald' | 'terracotta' | 'ochre' | 'clay';

export interface OrbBadgeProps {
  /** Warna orb 3D: emerald, terracotta, ochre, atau clay */
  theme?: OrbTheme;
  /** Ukuran orb: sm (32px), md (40px), lg (56px) */
  size?: 'sm' | 'md' | 'lg';
  /** Bentuk kontainer: circle (rounded-full) atau squircle (rounded-2xl) */
  shape?: 'circle' | 'squircle';
  /** Ikon atau elemen di dalam orb */
  children?: React.ReactNode;
  /** Kelas Tailwind tambahan */
  className?: string;
}

const orbThemeClass: Record<OrbTheme, string> = {
  emerald: 'orb-3d-emerald',
  terracotta: 'orb-3d-terracotta',
  ochre: 'orb-3d-ochre',
  clay: 'orb-3d-clay',
};

const orbSizeClass: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
};

/**
 * Orb3D Component
 *
 * Elemen bola 3D bertekstur cahaya radial untuk ikon pilar fitur maupun thumbnail jasa.
 */
export const Orb3D: React.FC<OrbBadgeProps> = ({
  theme = 'emerald',
  size = 'md',
  shape = 'circle',
  children,
  className = '',
}) => {
  return (
    <div
      className={`${orbThemeClass[theme]} ${orbSizeClass[size]} ${
        shape === 'squircle' ? '!rounded-2xl' : 'rounded-full'
      } flex items-center justify-center text-white shrink-0 select-none ${className}`}
    >
      {children}
    </div>
  );
};

export interface RotatingVerifiedStampProps {
  /** Teks melingkar pada stempel (default: "VERIFIED .AC.ID • STUDENT TALENT •") */
  text?: string;
  /** Kelas posisi/ukuran tambahan */
  className?: string;
}

/**
 * RotatingVerifiedStamp Component
 *
 * Stempel editorial berputar perlahan (`animate-spin-slow`) dengan ikon `BadgeCheck` Emerald di tengah,
 * persis seperti pada hero section referensi desain Studance.
 */
export const RotatingVerifiedStamp: React.FC<RotatingVerifiedStampProps> = ({
  text = 'VERIFIED .AC.ID • STUDENT TALENT •',
  className = '',
}) => {
  const pathId = React.useId();

  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-center justify-center w-24 h-24 relative select-none pointer-events-none ${className}`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full animate-spin-slow text-[#78716C]">
        <defs>
          <path
            id={pathId}
            d="M 50, 50 m -37, 0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0"
          />
        </defs>
        <text fontSize="8.2" fontWeight="600" letterSpacing="2.1" fill="currentColor">
          <textPath href={`#${pathId}`}>{text}</textPath>
        </text>
      </svg>
      <div className="absolute w-8 h-8 rounded-full neu-surface flex items-center justify-center text-[#0F9D6E]">
        <BadgeCheck className="w-4 h-4" />
      </div>
    </div>
  );
};

export interface FloatingOrbsProps {
  /** Menampilkan stempel melingkar Verified .ac.id di kanan atas */
  showStamp?: boolean;
  /** Kelas tambahan pada wrapper dekoratif */
  className?: string;
}

/**
 * FloatingOrbs Component
 *
 * Dekorasi 4 bola 3D melayang (`emerald`, `terracotta`, `ochre`, `clay`) + opsional stempel berputar
 * untuk latar belakang hero editorial Studance. Bersifat dekoratif (`aria-hidden="true"`).
 */
export const FloatingOrbs: React.FC<FloatingOrbsProps> = ({
  showStamp = true,
  className = '',
}) => {
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <div className="hidden md:block absolute top-0 left-6 w-14 h-14 orb-3d-emerald animate-float-slow" />
      <div className="hidden md:block absolute top-28 right-10 w-16 h-16 orb-3d-terracotta animate-float-reverse" />
      <div className="hidden lg:block absolute bottom-8 left-20 w-10 h-10 orb-3d-ochre animate-float-reverse" />
      <div className="hidden lg:block absolute bottom-6 right-24 w-12 h-12 orb-3d-clay animate-float-slow" />

      {showStamp && (
        <RotatingVerifiedStamp className="hidden lg:flex absolute right-2 -top-2" />
      )}
    </div>
  );
};

export default FloatingOrbs;
