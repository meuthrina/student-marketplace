import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { CreateProjectForm } from '@/components/features/client/CreateProjectForm';

export const metadata: Metadata = {
  title: 'Posting Proyek Baru | Studance',
  description:
    'Jelaskan kebutuhanmu secara ringkas dan terima proposal tersegel dari mahasiswa aktif terverifikasi.',
};

/**
 * CreateProjectPage (/posting-proyek & /client/projects/create)
 */
export default async function CreateProjectPage() {
  return (
    <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20">
      <Link
        href="/cari-proyek"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#52525B] hover:text-[#141416] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Cari Proyek
      </Link>

      <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416] mb-2">
        Posting Proyek Baru
      </h1>
      <p className="text-[14.5px] text-[#52525B] mb-6">
        Jelaskan kebutuhanmu secara ringkas dan terima proposal tersegel dari
        mahasiswa aktif terverifikasi.
      </p>

      <CreateProjectForm />
    </div>
  );
}
