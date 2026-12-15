'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, GraduationCap, Lock } from 'lucide-react';
import { FloatingOrbs } from '@/components/ui/FloatingOrbs';
import { useRole } from '@/contexts/RoleContext';

export interface HeroSectionProps {
  onSearchChange?: (query: string) => void;
  onCategorySelect?: (category: string) => void;
  selectedCategory?: string;
}

/**
 * HeroSection Component — Editorial 3D Hero (Canvas Reference)
 *
 * Menampilkan:
 * - 4 bola 3D melayang + Rotating Circular Verified Stamp (`FloatingOrbs`)
 * - Pill status Marketplace Eksklusif Mahasiswa Aktif Terverifikasi · 42+ Kampus Indonesia
 * - Headline Instrument Serif lintas prodi ("Karya nyata mahasiswa, dari kampus untuk semua.")
 * - 2 CTA utama (`Cari Jasa Mahasiswa` & `Buka Jasa Sekarang`)
 * - 3 pilar keamanan (Escrow Protection, Verified .ac.id & KTM, Sealed Proposal Vault)
 */
export const HeroSection: React.FC<HeroSectionProps> = () => {
  const { isVerifiedStudent } = useRole();

  return (
    <section
      aria-label="Hero Utama Studance"
      className="hero-backdrop relative pt-10 sm:pt-14 pb-16 sm:pb-24 px-4 sm:px-6 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto relative">
        {/* 3D Floating Orbs + Rotating Verified Stamp */}
        <FloatingOrbs showStamp />

        {/* Center Editorial Copy */}
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full neu-surface mb-6">
            <span className="w-2 h-2 rounded-full bg-[#0F9D6E] animate-pulse" />
            <span className="text-[12px] font-medium text-[#52525B]">
              Marketplace Eksklusif Mahasiswa Aktif Terverifikasi ·{' '}
              <strong className="text-[#141416]">42+ Kampus Indonesia</strong>
            </span>
          </div>

          <h1 className="font-editorial text-[46px] sm:text-[66px] lg:text-[74px] leading-[1.02] tracking-[-0.02em] text-[#141416]">
            Karya nyata mahasiswa,
            <br />
            <span className="italic text-[#141416]/85">
              dari kampus untuk semua.
            </span>
          </h1>

          <p className="mt-5 text-[15px] sm:text-[17px] leading-relaxed text-[#52525B] max-w-xl">
            Ubah skill kuliah lintas jurusan jadi karya dan penghasilan
            nyata—dengan Request Scope pra-checkout, Escrow aman, dan status
            Aktif/Sibuk ramah jadwal ujian.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/cari-jasa"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold shadow-lg hover:bg-[#27272A] transition-all"
            >
              <span>Cari Jasa Mahasiswa</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href={isVerifiedStudent ? '/etalase-saya' : '/buka-jasa'}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full neu-surface text-[14px] font-semibold text-[#141416] hover:bg-white transition-all"
            >
              <span>Buka Jasa Sekarang</span>
            </Link>
          </div>
        </div>

        {/* 3 Highlight Pillars */}
        <div className="mt-14 max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
          <div className="neu-surface rounded-3xl p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl orb-3d-emerald flex items-center justify-center text-white shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[13.5px] font-semibold text-[#141416]">
                Escrow Protection
              </p>
              <p className="text-[12px] text-[#52525B] mt-0.5">
                Dana aman di rekening bersama hingga hasil kerja disetujui.
              </p>
            </div>
          </div>

          <div className="neu-surface rounded-3xl p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl orb-3d-ochre flex items-center justify-center text-white shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[13.5px] font-semibold text-[#141416]">
                Verified .ac.id &amp; KTM
              </p>
              <p className="text-[12px] text-[#52525B] mt-0.5">
                Seluruh penyedia jasa adalah mahasiswa aktif terverifikasi.
              </p>
            </div>
          </div>

          <div className="neu-surface rounded-3xl p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl orb-3d-terracotta flex items-center justify-center text-white shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[13.5px] font-semibold text-[#141416]">
                Sealed Proposal Vault
              </p>
              <p className="text-[12px] text-[#52525B] mt-0.5">
                Penawaran proyek disegel kriptografis agar seleksi tetap adil.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
