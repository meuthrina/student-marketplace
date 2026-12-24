import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/guards';
import { VerifyStudentWizard } from '@/components/features/auth/VerifyStudentWizard';

export const metadata: Metadata = {
  title: 'Verifikasi Status Mahasiswa (.ac.id) | Studance',
  description:
    'Aktivasi status Mahasiswa Aktif Terverifikasi melalui OTP email kampus .ac.id (HMAC-SHA256) atau unggah foto KTM terenkripsi AES-256-GCM.',
};

export default async function VerifikasiMahasiswaPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+terlebih+dahulu+untuk+melakukan+verifikasi+mahasiswa.');
  }

  return (
    <VerifyStudentWizard
      initialUser={{
        email: session.email,
        studentStatus: session.studentStatus,
        campusDomain: session.campusDomain,
        campusName: session.campusName,
      }}
    />
  );
}

export const instant = false;
