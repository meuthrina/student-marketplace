import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/guards';
import { VerifyStudentWizard } from '@/components/features/auth/VerifyStudentWizard';

export const metadata: Metadata = {
  title: 'Verifikasi Status Mahasiswa (.ac.id) | Studance',
  description:
    'Aktivasi status Mahasiswa Aktif Terverifikasi melalui OTP email kampus .ac.id (HMAC-SHA256) atau unggah foto KTM terenkripsi AES-256-GCM.',
};

// Skeleton ringan selama wizard verifikasi mahasiswa dimuat
function VerifyWizardSkeleton() {
  return (
    <div
      className="max-w-2xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat formulir verifikasi mahasiswa"
    >
      <div className="h-12 w-72 rounded-2xl bg-[#EFECE6]" />
      <div className="h-12 rounded-full bg-[#EFECE6]" />
      <div className="h-72 rounded-[28px] bg-[#EFECE6]" />
    </div>
  );
}

export default async function VerifikasiMahasiswaPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+terlebih+dahulu+untuk+melakukan+verifikasi+mahasiswa.');
  }

  return (
    <Suspense fallback={<VerifyWizardSkeleton />}>
      <VerifyStudentWizard
        initialUser={{
          email: session.email,
          studentStatus: session.studentStatus,
          campusDomain: session.campusDomain,
          campusName: session.campusName,
        }}
      />
    </Suspense>
  );
}

export const instant = false;
