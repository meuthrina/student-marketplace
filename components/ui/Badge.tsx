import React from 'react';

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'dark'
  | 'info'
  | 'outline';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Gaya visual varian badge dalam palet Warm Soft-Neumorphism */
  variant?: BadgeVariant;
  /** Ukuran badge: sm (11.5px), md (13px) */
  size?: BadgeSize;
  /** Kustomisasi kelas Tailwind tambahan */
  className?: string;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-[#EFECE6] text-[#141416] border border-[#141416]/8',
  success: 'bg-[#E6F7F1] text-[#0F9D6E] border border-[#0F9D6E]/15',
  warning: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/20',
  danger: 'bg-[#FEE2E2] text-[#E05A47] border border-[#E05A47]/15',
  dark: 'bg-[#141416] text-[#F7F6F2] border border-[#141416]',
  info: 'bg-[#DBEAFE] text-[#2563EB] border border-[#2563EB]/15',
  outline: 'bg-white/90 text-[#52525B] border border-[#141416]/10 shadow-2xs',
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-2.5 py-1 text-[11.5px] gap-1.5',
  md: 'px-3.5 py-1.5 text-[13px] gap-2',
};

/**
 * Generic Badge Component — Warm Editorial Soft-Neumorphism Design System
 *
 * Komponen lencana generik untuk kategori jasa/proyek, status Escrow, dan label singkat.
 */
export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'sm',
  className = '',
  children,
  ...props
}) => {
  return (
    <span
      role="status"
      className={`inline-flex max-w-full min-w-0 items-center font-semibold rounded-full transition-colors select-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      <span className="truncate">{children}</span>
    </span>
  );
};

export default Badge;
