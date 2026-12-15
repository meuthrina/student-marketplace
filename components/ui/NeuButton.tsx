import React from 'react';

export type NeuButtonVariant = 'primary' | 'surface' | 'stone' | 'emerald' | 'danger' | 'ghost';
export type NeuButtonSize = 'sm' | 'md' | 'lg';

export interface NeuButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Varian tombol: primary (obsidian pill), surface (neu-surface cream), stone (#EFECE6), emerald (#0F9D6E), danger (#FEE2E2), ghost */
  variant?: NeuButtonVariant;
  /** Ukuran tombol: sm, md, lg */
  size?: NeuButtonSize;
  /** Lebar penuh 100% */
  fullWidth?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<NeuButtonVariant, string> = {
  primary: 'neu-pill-dark text-[#F7F6F2]',
  surface: 'neu-surface text-[#141416] hover:bg-white rounded-full',
  stone: 'bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] border border-[#141416]/8 rounded-full',
  emerald:
    'bg-[#0F9D6E] hover:bg-[#065F46] text-white rounded-full shadow-[0_10px_22px_-8px_rgba(15,157,110,0.45)]',
  danger: 'bg-[#FEE2E2] hover:bg-[#FECACA] text-[#E05A47] border border-[#E05A47]/15 rounded-full',
  ghost: 'bg-transparent hover:bg-[#EFECE6] text-[#52525B] hover:text-[#141416] rounded-full',
};

const sizeClasses: Record<NeuButtonSize, string> = {
  sm: 'px-4 py-2 text-[12.5px] gap-1.5',
  md: 'px-5 py-2.5 text-[13.5px] gap-2',
  lg: 'px-6 py-3.5 text-[14px] gap-2',
};

/**
 * NeuButton Component — Warm Editorial Soft-Neumorphism Design System
 *
 * Tombol aksi berbentuk kapsul (pill) dengan fokus aksesibilitas keyboard yang tegas
 * dan transisi halus sesuai sistem desain Studance.
 */
export const NeuButton = React.forwardRef<HTMLButtonElement, NeuButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      className = '',
      type = 'button',
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={`inline-flex items-center justify-center font-semibold transition-all select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416] disabled:opacity-50 disabled:pointer-events-none ${
          variantClasses[variant]
        } ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

NeuButton.displayName = 'NeuButton';

export default NeuButton;
