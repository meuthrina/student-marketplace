/**
 * File components/layout/Navbar.tsx berfungsi sebagai bilah navigasi utama (Single
 * Unified Floating Pill Navbar) lintas seluruh halaman Studance. Menu dropdown profil
 * dan drawer tablet dimuat secara lazy menggunakan next/dynamic (ssr: false) agar tidak
 * membebani bundel JavaScript awal (first paint) saat menu belum dibuka.
 * Acuan: docs/arsitektur.md & docs/kebutuhan.md
 */

'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import {
  GraduationCap,
  MessageSquare,
  ClipboardList,
  Bell,
  ChevronDown,
  Shield,
} from 'lucide-react';
import { NavbarLinks } from '@/components/layout/NavbarLinks';
import { NavbarMobileActions } from '@/components/layout/NavbarMobileActions';
import type { NavUser } from '@/components/layout/types';

// Muat dropdown profil secara dinamis (hanya saat pengguna login dan membuka menu profil)
const NavbarProfileDropdown = dynamic(
  () =>
    import('@/components/layout/NavbarProfileDropdown').then(
      (mod) => mod.NavbarProfileDropdown
    ),
  { ssr: false }
);

// Muat drawer navigasi tablet/seluler secara dinamis (hanya saat tombol hamburger dibuka)
const NavbarTabletDrawer = dynamic(
  () =>
    import('@/components/layout/NavbarTabletDrawer').then(
      (mod) => mod.NavbarTabletDrawer
    ),
  { ssr: false }
);

function getInitials(name = ''): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST'
  );
}

export interface NavbarProps {
  user: NavUser | null;
}

/**
 * Navbar Component — Single Unified Floating Pill Navigation Bar
 *
 * - KIRI: Brand Studance
 * - TENGAH: 6 menu kapsul konsisten (Beranda, Cari Jasa, Cari Proyek, Cara Kerja, Tentang, Buka Jasa)
 * - KANAN: Masuk/Daftar (tamu) atau Chat, Pesanan, Notifikasi, dan Dropdown Profil (pengguna login)
 * - Tanpa toggle Buyer/Seller dan tanpa ketergantungan RoleContext.
 */
function NavbarContent({ user }: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isAuthenticated = user !== null;
  const isVerified = user?.studentStatus === 'VERIFIED';
  const isAdmin = user?.role === 'ADMIN';

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2">
      <nav
        aria-label="Navigasi Utama"
        className="max-w-7xl mx-auto rounded-full px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2 bg-[#FBF9F5]/90 backdrop-blur-md border border-[#141416]/10 shadow-[0_10px_30px_-10px_rgba(20,20,22,0.08)]"
      >
        {/* KIRI: Brand */}
        <Link
          href="/"
          onClick={() => {
            setMobileMenuOpen(false);
            setProfileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141416] rounded-full"
          aria-label="Studance Beranda"
        >
          <div className="w-9 h-9 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <GraduationCap className="w-[18px] h-[18px]" />
          </div>
          <span className="font-bold text-[16px] tracking-[-0.025em] text-[#141416]">
            Studance
          </span>
        </Link>

        {/* TENGAH: 6 Menu Kapsul Konsisten */}
        <NavbarLinks isVerifiedStudent={isVerified} />

        {/* KANAN: Aksi berdasarkan status login nyata */}
        <div className="flex items-center gap-2 shrink-0">
          {!isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                href="/masuk"
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#141416] border border-[#141416]/15 hover:bg-[#EFECE6] transition-colors"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="px-4 sm:px-5 py-2 rounded-full text-[13px] font-semibold bg-[#141416] text-[#F7F6F2] hover:bg-[#27272A] transition-colors shadow-sm"
              >
                Daftar
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isAdmin && (
                <Link
                  href="/admin"
                  aria-label="Panel Admin"
                  className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                    pathname.startsWith('/admin')
                      ? 'bg-[#141416] text-[#F7F6F2]'
                      : 'bg-[#EFECE6] text-[#141416] hover:bg-[#E6E1D6]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </Link>
              )}

              <Link
                href="/chat"
                aria-label="Chat"
                onClick={() => setProfileMenuOpen(false)}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  pathname.startsWith('/chat')
                    ? 'bg-[#141416] text-[#F7F6F2]'
                    : 'hover:bg-[#EFECE6] text-[#141416]'
                }`}
              >
                <MessageSquare className="w-[18px] h-[18px]" />
              </Link>

              <Link
                href="/pesanan"
                aria-label="Pesanan"
                onClick={() => setProfileMenuOpen(false)}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  pathname.startsWith('/pesanan')
                    ? 'bg-[#141416] text-[#F7F6F2]'
                    : 'hover:bg-[#EFECE6] text-[#141416]'
                }`}
              >
                <ClipboardList className="w-[18px] h-[18px]" />
              </Link>

              <Link
                href="/notifikasi"
                aria-label="Notifikasi"
                onClick={() => setProfileMenuOpen(false)}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  pathname.startsWith('/notifikasi')
                    ? 'bg-[#141416] text-[#F7F6F2]'
                    : 'hover:bg-[#EFECE6] text-[#141416]'
                }`}
              >
                <Bell className="w-[18px] h-[18px]" />
              </Link>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Menu Profil Pengguna"
                  className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full hover:bg-[#EFECE6] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
                >
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center text-[12.5px] font-bold">
                      {getInitials(user.name)}
                    </div>
                    {isVerified && (
                      <span
                        title="Mahasiswa Terverifikasi .ac.id"
                        className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0F9D6E] text-white flex items-center justify-center ring-2 ring-[#FBF9F5]"
                      >
                        <GraduationCap className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {isAdmin && (
                      <span
                        title="Administrator"
                        className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#141416] text-white flex items-center justify-center ring-2 ring-[#FBF9F5]"
                      >
                        <Shield className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#52525B] hidden sm:block" />
                </button>

                {profileMenuOpen && (
                  <NavbarProfileDropdown
                    user={user}
                    isOpen={profileMenuOpen}
                    onClose={() => setProfileMenuOpen(false)}
                  />
                )}
              </div>
            </div>
          )}

          {/* Mobile/Tablet Hamburger Button */}
          <NavbarMobileActions
            isOpen={mobileMenuOpen}
            onToggle={() => setMobileMenuOpen((o) => !o)}
          />
        </div>
      </nav>

      {/* Mobile/Tablet Navigation Drawer (dimuat lazy saat dibuka) */}
      {mobileMenuOpen && (
        <NavbarTabletDrawer
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          isVerifiedStudent={isVerified}
          isAdmin={isAdmin}
          isAuthenticated={isAuthenticated}
        />
      )}
    </header>
  );
}

export const Navbar: React.FC<NavbarProps> = ({ user }) => {
  return (
    <Suspense fallback={null}>
      <NavbarContent user={user} />
    </Suspense>
  );
};

export default Navbar;
