'use client';

import React from 'react';
import { Menu, X } from 'lucide-react';

export interface NavbarMobileActionsProps {
  isOpen: boolean;
  onToggle: () => void;
}

/**
 * NavbarMobileActions — Tombol Hamburger Drawer Mobile/Tablet (< lg)
 */
export const NavbarMobileActions: React.FC<NavbarMobileActionsProps> = ({
  isOpen,
  onToggle,
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isOpen ? 'Tutup Menu Navigasi' : 'Buka Menu Navigasi'}
      aria-expanded={isOpen}
      className="lg:hidden w-9 h-9 rounded-full hover:bg-[#EFECE6] flex items-center justify-center text-[#141416] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
    >
      {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
    </button>
  );
};

export default NavbarMobileActions;
