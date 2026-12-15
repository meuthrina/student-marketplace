import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Globe, Cpu, Building2, TrendingUp } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Tentang Studance | Marketplace Mahasiswa Terverifikasi',
  description:
    'Memberdayakan mahasiswa Indonesia meraih proyek pertama dan monetisasi skill kuliah lintas jurusan.',
};

const pillars = [
  {
    icon: Globe,
    tag: 'SDGs 4 & SDGs 8',
    title: 'Pendidikan Berkualitas & Pekerjaan Layak',
    desc: 'Membuka akses proyek pertama bagi mahasiswa lintas jurusan agar pengalaman praktik berjalan beriringan dengan kemandirian finansial.',
  },
  {
    icon: Cpu,
    tag: 'Industri 4.0',
    title: 'Digitalisasi Talenta & Keamanan Kriptografi',
    desc: 'Menghadirkan sistem Rekening Bersama (Escrow), verifikasi identitas .ac.id, dan Sealed Proposal Vault yang modern dan transparan.',
  },
  {
    icon: Building2,
    tag: 'Kampus Berdampak',
    title: 'Menjembatani Ilmu Kampus dengan Masyarakat',
    desc: 'Menghubungkan keahlian mahasiswa—mulai dari riset, bahasa, desain, hingga teknologi—langsung kepada UMKM, organisasi, dan publik.',
  },
  {
    icon: TrendingUp,
    tag: 'Asta Cita',
    title: 'Pengembangan SDM Unggul & Ekonomi Kreatif',
    desc: 'Mendorong tumbuhnya wirausaha muda berbasis keahlian sejak bangku kuliah untuk memperkuat daya saing talenta muda Indonesia.',
  },
];

export default function TentangPage() {
  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
      <div className="neu-surface rounded-[32px] p-7 sm:p-12 mb-10">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Tentang Studance
        </span>
        <h1 className="font-editorial text-[40px] sm:text-[56px] leading-[1.05] text-[#141416] mt-2 max-w-3xl">
          Memberdayakan mahasiswa Indonesia meraih{' '}
          <span className="italic text-[#52525B]">
            proyek pertama &amp; monetisasi skill kuliah.
          </span>
        </h1>
        <p className="text-[15.5px] text-[#52525B] mt-4 max-w-2xl leading-relaxed">
          Banyak mahasiswa memiliki keahlian nyata—dari mengolah data,
          menerjemahkan naskah, membantu survei riset, hingga merancang
          visual—namun kesulitan mendapatkan panggung yang aman dan terpercaya.
          Studance hadir sebagai rumah kolaborasi eksklusif mahasiswa aktif
          terverifikasi.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/buka-jasa"
            className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A] transition-colors"
          >
            Mulai Buka Jasa
          </Link>
          <Link
            href="/cari-jasa"
            className="px-6 py-3 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[13.5px] font-semibold transition-colors"
          >
            Jelajahi Talenta
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.tag} className="neu-card rounded-[26px] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11.5px] font-semibold">
                  {p.tag}
                </span>
                <Icon className="w-5 h-5 text-[#141416]" />
              </div>
              <h2 className="font-editorial text-[28px] leading-snug text-[#141416]">
                {p.title}
              </h2>
              <p className="text-[14px] text-[#52525B] leading-relaxed">
                {p.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
