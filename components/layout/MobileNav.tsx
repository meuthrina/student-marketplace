'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Store, Briefcase, GraduationCap, User } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';

/**
 * MobileNav — Navigasi Bawah Seluler (<= 640px)
 *
 * Menggunakan sistem akun terpadu (tanpa pemisahan Buyer/Seller):
 * - Beranda (/beranda)
 * - Cari Jasa (/cari-jasa)
 * - Cari Proyek (/cari-proyek)
 * - Buka Jasa (/buka-jasa atau /etalase-saya jika Mahasiswa Terverifikasi)
 * - Profil / Masuk (/profil atau /masuk jika Guest)
 */
function MobileNavContent() {
  const pathname = usePathname();
  const { isAuthenticated, isVerifiedStudent } = useRole();

  const items = [
    {
      label: 'Beranda',
      href: '/beranda',
      icon: Home,
      active: pathname === '/' || pathname === '/beranda',
    },
    {
      label: 'Cari Jasa',
      href: '/cari-jasa',
      icon: Store,
      active:
        pathname.startsWith('/cari-jasa') || pathname.startsWith('/services'),
    },
    {
      label: 'Proyek',
      href: '/cari-proyek',
      icon: Briefcase,
      active:
        pathname.startsWith('/cari-proyek') ||
        pathname.startsWith('/posting-proyek') ||
        pathname.startsWith('/projects'),
    },
    {
      label: isVerifiedStudent ? 'Etalase' : 'Buka Jasa',
      href: isVerifiedStudent ? '/etalase-saya' : '/buka-jasa',
      icon: GraduationCap,
      active:
        pathname.startsWith('/buka-jasa') ||
        pathname.startsWith('/etalase-saya'),
    },
    {
      label: isAuthenticated ? 'Profil' : 'Masuk',
      href: isAuthenticated ? '/profil' : '/masuk',
      icon: User,
      active:
        pathname.startsWith('/profil') ||
        pathname.startsWith('/profile') ||
        pathname.startsWith('/masuk') ||
        pathname.startsWith('/login'),
    },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah Seluler"
      className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-[#FBF9F5]/95 backdrop-blur-md border-t border-[#141416]/10 px-2 py-1.5 shadow-[0_-8px_24px_rgba(20,20,22,0.06)]"
    >
      <div className="mx-auto flex w-full max-w-md items-center justify-around gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              className={`flex-1 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                item.active
                  ? 'bg-[#141416] text-[#F7F6F2]'
                  : 'text-[#52525B] hover:bg-[#EFECE6] hover:text-[#141416]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10.5px] font-semibold leading-tight truncate">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export const MobileNav: React.FC = () => {
  return (
    <Suspense fallback={null}>
      <MobileNavContent />
    </Suspense>
  );
};

export default MobileNav;
