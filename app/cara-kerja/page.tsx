import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cara Kerja | Studance — Marketplace Mahasiswa Terverifikasi',
  description:
    'Pelajari alur kerja Request Scope pra-checkout, verifikasi .ac.id ramah jadwal kuliah, Sealed Proposal Vault, dan perlindungan Escrow di Studance.',
};

const flows = [
  {
    num: '01',
    badge: 'Untuk Klien & Pembeli',
    title: 'Cari & Pesan Jasa dengan Request Scope Pra-Checkout',
    desc: 'Tidak ada lagi salah paham revisi. Sebelum dana dikunci di Escrow, klien dan mahasiswa menyepakati rincian pekerjaan (Request Scope) terlebih dahulu.',
    steps: [
      'Pilih jasa mahasiswa Verified .ac.id di halaman Cari Jasa.',
      'Kirim Request Scope berisi brief singkat & tenggat waktu.',
      'Setelah disepakati, dana diamankan di Escrow dan baru cair saat hasil di-ACC.',
    ],
    cta: 'Jelajahi Cari Jasa',
    path: '/cari-jasa',
  },
  {
    num: '02',
    badge: 'Untuk Mahasiswa Aktif',
    title: 'Buka Jasa Mahasiswa Terverifikasi & Ramah Jadwal Kuliah',
    desc: 'Cukup verifikasi email .ac.id atau KTM aktif, buka etalase jasamu lintas jurusan, dan kendalikan ketersediaan dengan Sakelar Aktif / Sibuk.',
    steps: [
      'Verifikasi status mahasiswa aktif melalui OTP .ac.id atau unggah KTM.',
      'Publikasikan listing jasa melalui Live Service Studio dalam hitungan menit.',
      'Aktifkan mode Sibuk saat pekan UTS/UAS tanpa perlu menghapus etalase.',
    ],
    cta: 'Pelajari Buka Jasa',
    path: '/buka-jasa',
  },
  {
    num: '03',
    badge: 'Bursa Proyek & Keamanan',
    title: 'Posting Proyek, Sealed Proposal Vault & Rekening Bersama (Escrow)',
    desc: 'Butuh bantuan spesifik atau ingin mencari talenta internal kampus? Posting proyek dan pilih proposal terbaik secara objektif.',
    steps: [
      'Posting brief proyek dengan pilihan Terbuka Umum atau Khusus Internal Kampus.',
      'Mahasiswa mengirim proposal tersegel (Sealed Proposal Vault) yang adil & transparan.',
      'Pilih pemenang, aktifkan Escrow, dan pantau progres di Order Workspace.',
    ],
    cta: 'Lihat Bursa Proyek',
    path: '/cari-proyek',
  },
];

export default function CaraKerjaPage() {
  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Alur Kerja &amp; Keamanan
        </span>
        <h1 className="font-editorial text-[42px] sm:text-[54px] leading-tight mt-1 text-[#141416]">
          Bagaimana <span className="italic text-[#52525B]">Studance Bekerja</span>
        </h1>
        <p className="text-[15px] text-[#52525B] mt-3">
          Dirancang dari nol untuk melindungi mahasiswa dan pemberi kerja dalam
          satu ekosistem kampus yang transparan.
        </p>
      </div>

      <div className="space-y-6">
        {flows.map((f) => (
          <section
            key={f.num}
            className="neu-surface rounded-[28px] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
          >
            <div className="lg:col-span-5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#EFECE6] text-[11.5px] font-semibold text-[#141416] mb-3">
                ALUR {f.num} · {f.badge}
              </span>
              <h2 className="font-editorial text-[30px] sm:text-[34px] leading-tight text-[#141416]">
                {f.title}
              </h2>
              <p className="text-[14px] text-[#52525B] mt-2.5 leading-relaxed">
                {f.desc}
              </p>
              <Link
                href={f.path}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold hover:bg-[#27272A] transition-colors"
              >
                <span>{f.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {f.steps.map((s, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-white border border-[#141416]/8 flex items-start gap-3"
                >
                  <span className="w-7 h-7 rounded-full bg-[#E6F7F1] text-[#0F9D6E] font-bold text-[12px] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <p className="text-[13.5px] text-[#141416] pt-0.5">{s}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
