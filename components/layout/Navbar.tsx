'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  GraduationCap,
  MessageSquare,
  ClipboardList,
  Bell,
  ChevronDown,
  Shield,
} from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';
import { NavbarLinks } from '@/components/layout/NavbarLinks';
import { NavbarProfileDropdown } from '@/components/layout/NavbarProfileDropdown';
import { NavbarMobileActions } from '@/components/layout/NavbarMobileActions';
import { NavbarTabletDrawer } from '@/components/layout/NavbarTabletDrawer';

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

/**
 * Navbar Component — Single Unified Floating Pill Navigation Bar
 *
 * Struktur Kiri-Tengah-Kanan sesuai spesifikasi Canvas:
 * - KIRI: Lingkaran hitam ikon GraduationCap + teks "Studance" (tanpa badge .ac.id)
 * - TENGAH: 6 menu kapsul konsisten (Beranda, Cari Jasa, Cari Proyek, Cara Kerja, Tentang, Buka Jasa)
 * - KANAN:
 *   - Guest: Tombol Masuk & Daftar
 *   - Login: Ikon Chat, Pesanan, Notifikasi (dengan Popover), dan Avatar Profil (dengan badge 🎓 / Shield + Dropdown)
 * - Tanpa toggle Buyer/Seller, tanpa indikator kurs di navbar, tanpa pill verifikasi kuning berdiri sendiri, tanpa tombol duplikat Buka Jasa di kanan.
 */
function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isAuthenticated,
    sessionUser,
    notifications,
    unreadNotifCount,
    unreadChatCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRole();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown/popover saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isVerified = Boolean(sessionUser?.isVerifiedStudent);
  const isAdmin = Boolean(
    sessionUser?.isAdmin || sessionUser?.activeRole === 'ADMIN'
  );

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2">
      <nav
        aria-label="Navigasi Utama"
        className="max-w-7xl mx-auto rounded-full px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2 bg-[#FBF9F5]/90 backdrop-blur-md border border-[#141416]/10 shadow-[0_10px_30px_-10px_rgba(20,20,22,0.08)]"
      >
        {/* A. KIRI: Brand (Circle Black + GraduationCap + Studance, NO .ac.id badge) */}
        <Link
          href="/beranda"
          onClick={() => {
            setMobileMenuOpen(false);
            setProfileMenuOpen(false);
            setNotifPopoverOpen(false);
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

        {/* B. TENGAH: 6 Menu Kapsul Abu-abu Muda (Konsisten untuk Semua User) */}
        <NavbarLinks />

        {/* C. KANAN: Area Aksi & Utilitas Berdasarkan Status Login */}
        <div className="flex items-center gap-2 shrink-0">
          {!isAuthenticated || !sessionUser ? (
            /* GUEST STATE */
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
            /* LOGGED IN STATE (User Umum, Mahasiswa Terverifikasi, Admin) */
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* 1. Chat Icon */}
              <Link
                href="/chat"
                aria-label="Chat"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setNotifPopoverOpen(false);
                }}
                className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  pathname.startsWith('/chat')
                    ? 'bg-[#141416] text-[#F7F6F2]'
                    : 'hover:bg-[#EFECE6] text-[#141416]'
                }`}
              >
                <MessageSquare className="w-[18px] h-[18px]" />
                {unreadChatCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E05A47] ring-2 ring-[#FBF9F5]" />
                )}
              </Link>

              {/* 2. Pesanan Icon */}
              <Link
                href="/pesanan"
                aria-label="Pesanan"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setNotifPopoverOpen(false);
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  pathname.startsWith('/pesanan')
                    ? 'bg-[#141416] text-[#F7F6F2]'
                    : 'hover:bg-[#EFECE6] text-[#141416]'
                }`}
              >
                <ClipboardList className="w-[18px] h-[18px]" />
              </Link>

              {/* 3. Notifikasi Icon + Popover */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifPopoverOpen((o) => !o);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifikasi"
                  aria-expanded={notifPopoverOpen}
                  className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                    notifPopoverOpen || pathname.startsWith('/notifikasi')
                      ? 'bg-[#141416] text-[#F7F6F2]'
                      : 'hover:bg-[#EFECE6] text-[#141416]'
                  }`}
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadNotifCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E05A47] ring-2 ring-[#FBF9F5]" />
                  )}
                </button>

                {notifPopoverOpen && (
                  <div
                    role="dialog"
                    aria-label="Daftar Notifikasi Terbaru"
                    className="absolute right-0 mt-3 w-80 sm:w-96 rounded-3xl bg-[#FFFFFF] border border-[#141416]/10 shadow-xl p-4 z-50 animate-fade-slide-up"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-[#141416]/8">
                      <span className="font-semibold text-[14px] text-[#141416]">
                        Notifikasi
                      </span>
                      {unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[12px] font-medium text-[#0F9D6E] hover:underline"
                        >
                          Tandai semua dibaca
                        </button>
                      )}
                    </div>

                    <div className="divide-y divide-[#141416]/6 max-h-72 overflow-y-auto my-1">
                      {notifications.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifPopoverOpen(false);
                            router.push(n.route || '/notifikasi');
                          }}
                          className={`w-full text-left py-3 px-2 rounded-xl hover:bg-[#F7F6F2] transition-colors flex items-start gap-2.5 ${
                            !n.read ? 'bg-[#FBF9F5]' : ''
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              !n.read ? 'bg-[#0F9D6E]' : 'bg-transparent'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#141416] leading-snug">
                              {n.title}
                            </p>
                            <p className="text-[12px] text-[#52525B] mt-0.5 line-clamp-2">
                              {n.desc}
                            </p>
                            <span className="text-[11px] text-[#78716C] mt-1 block">
                              {n.time}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>

                    <Link
                      href="/notifikasi"
                      onClick={() => setNotifPopoverOpen(false)}
                      className="block w-full mt-2 py-2 rounded-xl bg-[#EFECE6] hover:bg-[#E6E1D6] text-[12.5px] font-semibold text-[#141416] text-center transition-colors"
                    >
                      Lihat Semua Notifikasi
                    </Link>
                  </div>
                )}
              </div>

              {/* 4. Avatar Profil + Badge Wisuda / Admin + Dropdown Menu */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((o) => !o);
                    setNotifPopoverOpen(false);
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Menu Profil Pengguna"
                  className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full hover:bg-[#EFECE6] transition-colors"
                >
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center text-[12.5px] font-bold">
                      {getInitials(sessionUser.name)}
                    </div>
                    {isVerified && (
                      <span
                        title="Mahasiswa Terverifikasi .ac.id"
                        className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0F9D6E] text-white flex items-center justify-center text-[9px] ring-2 ring-[#FBF9F5]"
                      >
                        🎓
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

                <NavbarProfileDropdown
                  isOpen={profileMenuOpen}
                  onClose={() => setProfileMenuOpen(false)}
                />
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

      {/* Mobile/Tablet Navigation Drawer */}
      <NavbarTabletDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
    </header>
  );
}

export const Navbar: React.FC = () => {
  return (
    <Suspense fallback={null}>
      <NavbarContent />
    </Suspense>
  );
};

export default Navbar;
