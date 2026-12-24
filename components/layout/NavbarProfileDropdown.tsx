'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User as UserIcon,
  Store,
  Briefcase,
  Wallet,
  Shield,
  HelpCircle,
  LogOut,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import type { NavUser } from './types';

export interface NavbarProfileDropdownProps {
  user: NavUser;
  isOpen: boolean;
  onClose: () => void;
}

interface DropdownLinkProps {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}

function DropdownLinkItem({ href, icon: Icon, label, onClick }: DropdownLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      role="menuitem"
      className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#141416] hover:bg-[#EFECE6] flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
    >
      <Icon className="w-4 h-4 text-[#52525B] shrink-0" />
      <span>{label}</span>
    </Link>
  );
}

/**
 * NavbarProfileDropdown — Unified Account Dropdown (Tanpa Toggle Buyer/Seller)
 */
export const NavbarProfileDropdown: React.FC<NavbarProfileDropdownProps> = ({
  user,
  isOpen,
  onClose,
}) => {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  if (!isOpen) return null;

  const isVerified = user.studentStatus === 'VERIFIED';
  const isAdmin = user.role === 'ADMIN';

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/auth/sign-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
    } finally {
      setSigningOut(false);
      onClose();
      router.push('/masuk');
      router.refresh();
    }
  };

  return (
    <div
      role="menu"
      aria-label="Menu Akun Pengguna"
      className="absolute right-0 mt-3 w-72 sm:w-80 rounded-3xl bg-[#FFFFFF] border border-[#141416]/10 shadow-xl p-4 z-50 animate-fade-slide-up"
    >
      {/* Header Identitas */}
      <div className="pb-3 border-b border-[#141416]/8">
        <p className="text-[14.5px] font-bold text-[#141416] truncate">
          {user.name}
        </p>
        <p className="text-[12px] text-[#78716C] truncate">{user.email}</p>

        {isVerified && (
          <span className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11px] font-semibold">
            <GraduationCap className="w-3.5 h-3.5" />
            Mahasiswa Aktif Terverifikasi
          </span>
        )}

        {isVerified && (
          <p className="mt-1.5 text-[11.5px] text-[#52525B]">
            Status ketersediaan:{' '}
            <strong className={user.isAvailable ? 'text-[#0F9D6E]' : 'text-[#E05A47]'}>
              {user.isAvailable ? 'Aktif' : 'Sibuk'}
            </strong>
          </p>
        )}

        {isAdmin && (
          <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[11px] font-semibold">
            <Shield className="w-3 h-3" /> Administrator Sistem
          </span>
        )}
      </div>

      {/* Daftar Menu Utama */}
      <div className="py-2 space-y-0.5">
        <DropdownLinkItem
          href="/profil"
          icon={UserIcon}
          label="Profil Saya"
          onClick={onClose}
        />
        {isVerified && (
          <DropdownLinkItem
            href="/etalase-saya"
            icon={Store}
            label="Etalase Jasa Saya"
            onClick={onClose}
          />
        )}
        <DropdownLinkItem
          href="/proyek-saya"
          icon={Briefcase}
          label="Proyek Saya"
          onClick={onClose}
        />
        <DropdownLinkItem
          href="/dompet"
          icon={Wallet}
          label="Dompet & Withdraw"
          onClick={onClose}
        />
        {isAdmin && (
          <DropdownLinkItem
            href="/admin"
            icon={Shield}
            label="Panel Administrator"
            onClick={onClose}
          />
        )}

        {!isVerified && !isAdmin && (
          <Link
            href="/verifikasi-mahasiswa"
            onClick={onClose}
            role="menuitem"
            className="w-full mt-2 px-3 py-2.5 rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] text-[12.5px] font-semibold text-left flex items-center justify-between transition-colors"
          >
            <span>Verifikasi Mahasiswa (Buka Jasa)</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        )}
      </div>

      {/* Bantuan & Keluar */}
      <div className="pt-2 border-t border-[#141416]/8 space-y-0.5">
        <DropdownLinkItem
          href="/bantuan"
          icon={HelpCircle}
          label="Pusat Bantuan & Komplain"
          onClick={onClose}
        />
        <button
          type="button"
          role="menuitem"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
          className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#E05A47] hover:bg-[#FEE2E2]/60 flex items-center gap-2.5 transition-colors disabled:opacity-50"
        >
          <LogOut className="w-4 h-4" />
          <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
        </button>
      </div>
    </div>
  );
};

export default NavbarProfileDropdown;
