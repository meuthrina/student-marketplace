import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { VerifyStudentWizard } from '@/components/features/auth/VerifyStudentWizard';

export const metadata: Metadata = {
  title: 'Verifikasi Mahasiswa Kampus | Studance',
  description:
    'Validasi identitas akademik mahasiswa aktif via email .ac.id dan token OTP kriptografi HMAC-SHA256.',
};

export default async function VerifyStudentPage() {
  return (
    <div className="w-full min-h-screen">
      <Suspense
        fallback={
          <div className="mx-auto max-w-xl py-16 text-center text-xs font-semibold text-[#78716C]">
            Memuat Halaman Verifikasi...
          </div>
        }
      >
        <VerifyStudentWizard />
      </Suspense>
    </div>
  );
}
