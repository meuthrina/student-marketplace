'use client';

import React from 'react';
import Link from 'next/link';
import {
  User as UserIcon,
  Store,
  Briefcase,
  Wallet,
  Shield,
  HelpCircle,
  LogOut,
  ArrowRight,
} from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';

export interface NavbarProfileDropdownProps {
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
      className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#141416] hover:bg-[#EFECE6] flex items-center gap-2.5 transition-colors"
    >
      <Icon className="w-4 h-4 text-[#52525B] shrink-0" />
      <span>{label}</span>
    </Link>
  );
}

/**
 * NavbarProfileDropdown — Unified Account Dropdown (Tanpa Toggle Buyer/Seller)
 *
 * Menampilkan:
 * - Identitas pengguna + badge Mahasiswa Aktif Terverifikasi 🎓 atau Administrator
 * - Sakelar Status Akademik (Aktif / Sibuk) KHUSUS jika Mahasiswa Terverifikasi
 * - Daftar menu terpadu: Profil Saya, Etalase Jasa Saya (khusus Mahasiswa Verified), Proyek Saya, Dompet & Withdraw, Panel Admin (khusus Admin)
 * - Highlight Verifikasi Mahasiswa (khusus User Umum belum verifikasi)
 * - Pusat Bantuan & Komplain + Keluar
 */
export const NavbarProfileDropdown: React.FC<NavbarProfileDropdownProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    sessionUser,
    academicStatus,
    toggleAcademicStatus,
    logout,
  } = useRole();

  if (!isOpen || !sessionUser) return null;

  const isVerified = Boolean(sessionUser.isVerifiedStudent);
  const isAdmin = Boolean(sessionUser.isAdmin || sessionUser.activeRole === 'ADMIN');

  return (
    <div
      role="menu"
      aria-label="Menu Akun Pengguna"
      className="absolute right-0 mt-3 w-72 sm:w-80 rounded-3xl bg-[#FFFFFF] border border-[#141416]/10 shadow-xl p-4 z-50 animate-fade-slide-up"
    >
      {/* Header Identitas */}
      <div className="pb-3 border-b border-[#141416]/8">
        <p className="text-[14.5px] font-bold text-[#141416] truncate">
          {sessionUser.name}
        </p>
        <p className="text-[12px] text-[#78716C] truncate">{sessionUser.email}</p>

        {isVerified && (
          <div className="mt-2 space-y-1">
            {sessionUser.campusName && (
              <p className="text-[12px] font-medium text-[#52525B]">
                {sessionUser.campusName}
              </p>
            )}
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11px] font-semibold">
              Mahasiswa Aktif Terverifikasi 🎓
            </span>
          </div>
        )}

        {isAdmin && (
          <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[11px] font-semibold">
            <Shield className="w-3 h-3" /> Administrator Sistem
          </span>
        )}
      </div>

      {/* Sakelar Status Akademik (HANYA jika Mahasiswa Terverifikasi) */}
      {isVerified && (
        <div className="py-3 border-b border-[#141416]/8">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#141416]">
              {academicStatus === 'aktif' ? '🟢 Status: Aktif' : '🔴 Status: Sibuk'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={academicStatus === 'aktif'}
              aria-label="Ubah status akademik Aktif atau Sibuk"
              onClick={() => void toggleAcademicStatus()}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                academicStatus === 'aktif' ? 'bg-[#0F9D6E]' : 'bg-[#E05A47]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  academicStatus === 'aktif' ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <p className="text-[11px] text-[#78716C] mt-1">
            Nonaktifkan sementara saat ujian/sibuk kuliah.
          </p>
        </div>
      )}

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

        {/* Highlight Verifikasi Mahasiswa (HANYA di dalam dropdown untuk User Umum) */}
        {!isVerified && !isAdmin && (
          <Link
            href="/verifikasi-mahasiswa"
            onClick={onClose}
            className="w-full mt-2 px-3 py-2.5 rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] text-[12.5px] font-semibold text-left flex items-center justify-between transition-colors"
          >
            <span>🎓 Verifikasi Mahasiswa (Buka Jasa)</span>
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
          onClick={() => {
            onClose();
            void logout();
          }}
          className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#E05A47] hover:bg-[#FEE2E2]/60 flex items-center gap-2.5 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );
};

export default NavbarProfileDropdown;
