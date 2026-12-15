import VerifyStudentPage from '@/app/(auth)/auth/verify-student/page';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verifikasi Status Mahasiswa (.ac.id) | Studance',
  description:
    'Aktivasi status Mahasiswa Aktif Terverifikasi melalui token OTP kriptografi HMAC-SHA256 email kampus .ac.id.',
};

/**
 * Rute /verifikasi-mahasiswa — Terintegrasi dengan Wizard Verifikasi HMAC OTP Kampus
 */
export default VerifyStudentPage;
