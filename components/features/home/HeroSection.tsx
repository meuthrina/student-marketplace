'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, GraduationCap, Lock } from 'lucide-react';

/**
 * HeroSection — Beranda Utama Studance (tanpa RoleContext / toggle role).
 */
export const HeroSection: React.FC = () => {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
      <div className="neu-surface rounded-[32px] px-6 sm:px-10 py-10 sm:py-14 relative overflow-hidden">
        <div className="max-w-3xl space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-semibold">
            <GraduationCap className="w-4 h-4" />
            <span>Eksklusif Mahasiswa Aktif Terverifikasi (.ac.id / KTM)</span>
          </div>

          <h1 className="font-editorial text-[42px] sm:text-[58px] leading-[1.05] text-[#141416] tracking-[-0.02em]">
            Ruang Karya &amp; Proyek Nyata bagi Talenta Kampus Indonesia
          </h1>

          <p className="text-[15px] sm:text-[16.5px] text-[#52525B] leading-relaxed max-w-2xl">
            Dua mekanisme transaksi terpisah dalam satu platform:{' '}
            <strong className="text-[#141416]">Katalog Jasa</strong> untuk memesan paket layanan
            langsung dan <strong className="text-[#141416]">Papan Proyek</strong> untuk kebutuhan
            khusus — seluruhnya dilindungi <strong className="text-[#141416]">Proteksi Dana</strong>{' '}
            dan bukti portofolio bertanda tangan digital.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/cari-jasa"
              className="px-6 py-3 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              <span>Jelajahi Katalog Jasa</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/cari-proyek"
              className="px-6 py-3 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Lihat Papan Proyek</span>
            </Link>
            <Link
              href="/posting-proyek"
              className="px-5 py-3 rounded-full border border-[#141416]/15 hover:bg-[#FFFFFF] text-[#141416] text-[13.5px] font-semibold transition-colors"
            >
              Posting Proyek
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-[12.5px] text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0F9D6E]" />
              Proteksi Dana hingga ACC Klien
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#2563EB]" />
              Sealed Proposal Vault (AES-256-GCM)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
