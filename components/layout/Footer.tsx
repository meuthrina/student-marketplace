'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Footer Component — Editorial Warm Minimalist Footer (Canvas Reference)
 */
export const Footer: React.FC = () => {
  return (
    <footer
      aria-label="Penutup Halaman dan Informasi Hak Cipta"
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 border-t border-[#141416]/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-[#78716C] pb-24 sm:pb-8"
    >
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
        <Link href="/beranda" className="font-bold text-[#141416] hover:underline">
          Studance
        </Link>
        <span>•</span>
        <span>
          © 2026 Marketplace Eksklusif Mahasiswa Aktif Terverifikasi Indonesia
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 font-medium">
        <Link href="/cari-jasa" className="hover:text-[#141416] transition-colors">
          Cari Jasa
        </Link>
        <Link href="/cari-proyek" className="hover:text-[#141416] transition-colors">
          Cari Proyek
        </Link>
        <Link href="/cara-kerja" className="hover:text-[#141416] transition-colors">
          Cara Kerja
        </Link>
        <Link href="/tentang" className="hover:text-[#141416] transition-colors">
          Tentang
        </Link>
        <Link href="/bantuan" className="hover:text-[#141416] transition-colors">
          Bantuan
        </Link>
      </div>
    </footer>
  );
};

export default Footer;
