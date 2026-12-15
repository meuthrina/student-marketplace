import React from 'react';

export type CardSurfaceVariant = 'raised' | 'surface' | 'inset' | 'floating';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Elemen konten di dalam kartu */
  children: React.ReactNode;
  /** Kustomisasi kelas Tailwind tambahan */
  className?: string;
  /** Fungsi handler saat kartu diklik */
  onClick?: () => void;
  /** Apakah efek bayangan hover & elevasi mikro diaktifkan */
  hoverEffect?: boolean;
  /** Varian permukaan Soft-Neumorphism: raised (putih), surface (cream #FBF9F5), inset (#EFECE6), floating (translucent) */
  variant?: CardSurfaceVariant;
  /** Tag elemen semantik yang digunakan (default: 'div') */
  as?: 'div' | 'article' | 'section';
}

const variantClasses: Record<CardSurfaceVariant, string> = {
  raised: 'neu-raised',
  surface: 'neu-surface',
  inset: 'neu-inset',
  floating: 'neu-floating',
};

/**
 * GlassCard Component — Adapted to Warm Soft-Neumorphism Design System
 *
 * Mempertahankan API komponen `GlassCard` untuk kompatibilitas mundur lintas halaman,
 * sembari menerapkan permukaan Soft-Neumorphism (`#FFFFFF` / `#FBF9F5`), radius 26px,
 * border halus `rgba(20,20,22,0.08)`, dan elevasi hover yang presisi.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  onClick,
  hoverEffect = false,
  variant = 'raised',
  as: Component = 'div',
  ...props
}) => {
  const isInteractive = Boolean(onClick);
  const surfaceClass = variantClasses[variant] || variantClasses.raised;

  return (
    <Component
      onClick={onClick}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onKeyDown={
        isInteractive
          ? (e: React.KeyboardEvent<HTMLDivElement>) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={`${surfaceClass} rounded-[26px] p-5 ${
        hoverEffect ? 'neu-raised-hover' : ''
      } ${
        isInteractive
          ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141416]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};

export default GlassCard;
