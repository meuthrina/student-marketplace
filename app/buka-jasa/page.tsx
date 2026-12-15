'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRole } from '@/contexts/RoleContext';

export default function BukaJasaPage() {
  const router = useRouter();
  const { isAuthenticated, isVerifiedStudent } = useRole();

  useEffect(() => {
    if (isVerifiedStudent) {
      router.replace('/etalase-saya');
    }
  }, [isVerifiedStudent, router]);

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
      <div className="neu-surface rounded-[32px] p-7 sm:p-12 text-center flex flex-col items-center">
        <span className="px-3.5 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-semibold mb-4">
          🎓 Khusus Mahasiswa Aktif Indonesia
        </span>
        <h1 className="font-editorial text-[42px] sm:text-[58px] leading-[1.04] max-w-2xl text-[#141416]">
          Ubah keahlian kuliahmu jadi{' '}
          <span className="italic text-[#52525B]">
            etalase jasa terverifikasi.
          </span>
        </h1>
        <p className="text-[15px] text-[#52525B] mt-4 max-w-xl leading-relaxed">
          Tidak terbatas jurusan IT—mahasiswa Psikologi, Komunikasi, Sastra,
          Statistika, DKV, hingga Hukum dapat menawarkan jasanya dengan
          perlindungan Escrow.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {!isAuthenticated ? (
            <>
              <Link
                href="/daftar"
                className="px-6 py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold shadow-md hover:bg-[#27272A] transition-colors"
              >
                Daftar &amp; Mulai Buka Jasa
              </Link>
              <Link
                href="/masuk"
                className="px-6 py-3.5 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[14px] font-semibold transition-colors"
              >
                Sudah punya akun? Masuk
              </Link>
            </>
          ) : (
            <Link
              href="/verifikasi-mahasiswa"
              className="px-7 py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold shadow-md hover:bg-[#27272A] transition-colors"
            >
              🎓 Verifikasi Status Mahasiswa Sekarang
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
        {[
          {
            title: 'Bebas Atur Jadwal Kuliah',
            desc: 'Gunakan Sakelar Status Aktif / Sibuk kapan saja saat musim ujian atau padat tugas.',
          },
          {
            title: 'Pembayaran Aman Escrow',
            desc: 'Tidak ada drama klien kabur—dana sudah diamankan sebelum kamu mulai bekerja.',
          },
          {
            title: 'Portofolio Terverifikasi',
            desc: 'Setiap pesanan selesai menambah rating dan reputasi resmi di profil Studance-mu.',
          },
        ].map((item) => (
          <div key={item.title} className="neu-card rounded-[24px] p-6">
            <h3 className="text-[16px] font-semibold text-[#141416]">
              {item.title}
            </h3>
            <p className="text-[13.5px] text-[#52525B] mt-2 leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
