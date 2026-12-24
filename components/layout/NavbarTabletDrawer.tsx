'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getUnifiedNavItems } from './NavbarLinks';

export interface NavbarTabletDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isVerifiedStudent: boolean;
  isAdmin: boolean;
  isAuthenticated: boolean;
}

/**
 * NavbarTabletDrawer — Mobile/Tablet Navigation Drawer (< lg)
 */
export const NavbarTabletDrawer: React.FC<NavbarTabletDrawerProps> = ({
  isOpen,
  onClose,
  isVerifiedStudent,
  isAdmin,
  isAuthenticated,
}) => {
  const pathname = usePathname();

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

      {isAdmin && (
        <Link
          href="/admin"
          onClick={onClose}
          className="block w-full text-left px-4 py-2.5 rounded-2xl text-[14px] font-semibold text-[#141416] bg-[#EFECE6] hover:bg-[#E6E1D6] transition-colors"
        >
          Panel Admin
        </Link>
      )}

      {!isAuthenticated && (
        <div className="pt-2 border-t border-[#141416]/10 grid grid-cols-2 gap-2">
          <Link
            href="/masuk"
            onClick={onClose}
            className="text-center px-4 py-2.5 rounded-full text-[13.5px] font-semibold text-[#141416] border border-[#141416]/15 hover:bg-[#EFECE6]"
          >
            Masuk
          </Link>
          <Link
            href="/daftar"
            onClick={onClose}
            className="text-center px-4 py-2.5 rounded-full text-[13.5px] font-semibold bg-[#141416] text-[#F7F6F2] hover:bg-[#27272A]"
          >
            Daftar
          </Link>
        </div>
      )}
    </div>
  );
};

export default NavbarTabletDrawer;
