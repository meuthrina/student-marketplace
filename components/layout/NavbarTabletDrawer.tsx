'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRole } from '@/contexts/RoleContext';
import { getUnifiedNavItems } from './NavbarLinks';

export interface NavbarTabletDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * NavbarTabletDrawer — Mobile/Tablet Navigation Drawer (< lg)
 * Merender 6 menu konsisten Studance sesuai spesifikasi Canvas.
 */
export const NavbarTabletDrawer: React.FC<NavbarTabletDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const pathname = usePathname();
  const { isVerifiedStudent } = useRole();

  if (!isOpen) return null;

  const navItems = getUnifiedNavItems(isVerifiedStudent);

  return (
    <div
      role="menu"
      aria-label="Menu Navigasi Seluler"
      className="lg:hidden max-w-7xl mx-auto mt-2 rounded-3xl bg-[#FBF9F5] border border-[#141416]/10 shadow-xl p-4 space-y-1.5 animate-fade-slide-up"
    >
      {navItems.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onClose}
            aria-current={active ? 'page' : undefined}
            className={`block w-full text-left px-4 py-2.5 rounded-2xl text-[14px] transition-colors ${
              active
                ? 'bg-[#141416] text-[#F7F6F2] font-semibold'
                : 'text-[#52525B] font-medium hover:bg-[#EFECE6]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
};

export default NavbarTabletDrawer;
