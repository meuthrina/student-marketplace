'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRole } from '@/contexts/RoleContext';

export interface NavItemConfig {
  label: string;
  href: string;
  match: (pathname: string) => boolean;
}

export function getUnifiedNavItems(isVerifiedStudent: boolean): NavItemConfig[] {
  return [
    {
      label: 'Beranda',
      href: '/beranda',
      match: (p) => p === '/' || p === '/beranda',
    },
    {
      label: 'Cari Jasa',
      href: '/cari-jasa',
      match: (p) =>
        p.startsWith('/cari-jasa') ||
        p.startsWith('/services') ||
        p.startsWith('/jasa'),
    },
    {
      label: 'Cari Proyek',
      href: '/cari-proyek',
      match: (p) =>
        p.startsWith('/cari-proyek') ||
        p.startsWith('/posting-proyek') ||
        p.startsWith('/projects') ||
        p.startsWith('/client/projects'),
    },
    {
      label: 'Cara Kerja',
      href: '/cara-kerja',
      match: (p) => p.startsWith('/cara-kerja'),
    },
    {
      label: 'Tentang',
      href: '/tentang',
      match: (p) => p.startsWith('/tentang') || p.startsWith('/about'),
    },
    {
      label: 'Buka Jasa',
      href: isVerifiedStudent ? '/etalase-saya' : '/buka-jasa',
      match: (p) =>
        p.startsWith('/buka-jasa') || p.startsWith('/etalase-saya'),
    },
  ];
}

/**
 * NavbarLinks — 6 Menu Kapsul Konsisten (Warm Stone Pill)
 */
export const NavbarLinks: React.FC = () => {
  const pathname = usePathname();
  const { isVerifiedStudent } = useRole();
  const navItems = getUnifiedNavItems(isVerifiedStudent);

  return (
    <div
      role="menubar"
      aria-label="Menu Navigasi Utama"
      className="hidden lg:flex items-center p-1 rounded-full bg-[#EFECE6] border border-[#141416]/5 gap-0.5 shrink-0"
    >
      {navItems.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`px-3.5 py-1.5 rounded-full text-[13px] transition-all whitespace-nowrap ${
              active
                ? 'bg-[#FFFFFF] text-[#141416] font-semibold shadow-sm'
                : 'text-[#52525B] font-medium hover:text-[#141416]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
};

export default NavbarLinks;
