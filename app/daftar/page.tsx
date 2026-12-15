import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RegisterForm } from '@/components/features/auth/RegisterForm';

export const metadata: Metadata = {
  title: 'Daftar Akun Baru | Studance — Marketplace Mahasiswa',
  description:
    'Mulai sebagai User Umum di Studance, lalu verifikasi .ac.id kapan saja jika ingin membuka jasa.',
};

/**
 * Halaman Daftar Akun (/daftar) — Editorial Soft-Neumorphism
 */
export default function DaftarPage() {
  return (
    <div className="max-w-lg w-full mx-auto px-4 pt-10 pb-20">
      <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <h1 className="font-editorial text-[38px] leading-tight text-[#141416]">
            Daftar Akun Baru
          </h1>
          <p className="text-[13.5px] text-[#52525B] mt-1">
            Mulai sebagai User Umum, lalu verifikasi{' '}
            <strong className="text-[#141416]">.ac.id</strong> kapan saja jika
            ingin membuka jasa.
          </p>
        </div>

        <RegisterForm />
      </div>

      <div className="text-center text-[12.5px] text-[#78716C] mt-5">
        <Link href="/beranda" className="hover:text-[#141416] font-medium">
          &larr; Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
