import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/features/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Masuk | Studance — Marketplace Mahasiswa Terverifikasi',
  description:
    'Satu akun terpadu untuk memesan jasa, memposting proyek, maupun membuka jasa mahasiswa terverifikasi.',
};

export const instant = false;

export interface MasukPageProps {
  searchParams?: Promise<{ notice?: string }>;
}

export default async function MasukPage({ searchParams }: MasukPageProps) {
  const resolved = searchParams ? await searchParams : {};

  return (
    <div className="max-w-md w-full mx-auto px-4 pt-10 pb-20">
      <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <h1 className="font-editorial text-[38px] leading-tight text-[#141416]">
            Masuk ke Studance
          </h1>
          <p className="text-[13.5px] text-[#52525B] mt-1">
            Satu akun terpadu untuk memesan jasa, memposting proyek, maupun
            membuka jasa.
          </p>
        </div>

        <LoginForm loginNotice={resolved.notice} />
      </div>

      <div className="text-center text-[12.5px] text-[#78716C] mt-5">
        <Link href="/" className="hover:text-[#141416] font-medium">
          &larr; Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
