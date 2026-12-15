'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, AlertCircle, ShieldCheck } from 'lucide-react';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { useRole } from '@/contexts/RoleContext';
import {
  requestVerificationToken,
  verifyStudentTokenAction,
} from '@/app/actions/verifyStudent';

const UNIVERSITIES = [
  'Universitas Pertamina',
  'Universitas Indonesia',
  'Institut Teknologi Bandung',
  'Universitas Gadjah Mada',
  'Institut Teknologi Sepuluh Nopember',
  'Universitas Padjadjaran',
  'Binus University',
];

/**
 * VerifyStudentWizard — Aktivasi Status Mahasiswa Aktif (.ac.id + HMAC-SHA256 OTP)
 *
 * Tetap menggunakan Server Actions `requestVerificationToken` dan `verifyStudentTokenAction`
 * di `app/actions/verifyStudent.ts` (HMAC-SHA256 timing-safe verification + pembaruan sesi otomatis).
 */
export function VerifyStudentWizard() {
  const {
    isAuthenticated,
    isVerifiedStudent,
    sessionUser,
    setIsVerifiedStudent,
    refreshSession,
  } = useRole();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [university, setUniversity] = useState(
    sessionUser?.campusName || 'Universitas Pertamina'
  );
  const [major, setMajor] = useState(sessionUser?.major || 'Ilmu Komputer');
  const [nim, setNim] = useState(sessionUser?.studentId || '105224029');
  const [email, setEmail] = useState(
    sessionUser?.email?.endsWith('.ac.id')
      ? sessionUser.email
      : 'mahasiswa@student.universitaspertamina.ac.id'
  );
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [demoOtp, setDemoOtp] = useState<string>('');
  const [tokenPreview, setTokenPreview] = useState<string>('');

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.toLowerCase().endsWith('.ac.id')) {
      setError(
        'Email harus menggunakan domain kampus resmi berakhiran .ac.id (misal: @student.universitaspertamina.ac.id)'
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await requestVerificationToken(email, nim || '105224029');
      if (result.success) {
        setDemoOtp(result.demoOtp || '');
        setTokenPreview(result.tokenPreview || '');
        setStep(2);
      } else {
        setError(result.message);
      }
    } catch {
      setError(
        'Terjadi kendala saat menghubungi server verifikasi. Silakan coba lagi.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const fullOtp = otp.join('');

    if (fullOtp.length !== 6) {
      setError('Silakan masukkan 6 digit token verifikasi secara lengkap.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await verifyStudentTokenAction(
        email,
        nim || '105224029',
        fullOtp
      );
      if (result.success) {
        setIsVerifiedStudent(true);
        await refreshSession();
        setStep(3);
      } else {
        setError(result.message);
        setAttemptsLeft((prev) => Math.max(0, prev - 1));
      }
    } catch {
      setError('Terjadi kendala saat memverifikasi token OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthenticated && isVerifiedStudent && step !== 3) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#E6F7F1] text-[#0F9D6E] flex items-center justify-center mx-auto">
          <BadgeCheck className="w-8 h-8" />
        </div>
        <h1 className="font-editorial text-[36px] leading-tight text-[#141416]">
          Akun Kamu Sudah Terverifikasi!
        </h1>
        <p className="text-[14px] text-[#52525B]">
          {sessionUser?.campusName || university} ·{' '}
          {sessionUser?.major || major}
          {sessionUser?.studentId ? ` (NIM ${sessionUser.studentId})` : ''}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/etalase-saya"
            className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
          >
            Buka Etalase Jasa Saya →
          </Link>
          <Link
            href="/cari-proyek"
            className="px-6 py-3 rounded-full bg-[#EFECE6] text-[#141416] text-[13.5px] font-semibold"
          >
            Jelajahi Bursa Proyek
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
      <div className="mb-6">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Aktivasi Penyedia Jasa Mahasiswa · Langkah {step} dari 3
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight mt-1 text-[#141416]">
          Verifikasi Status Mahasiswa
        </h1>
        <p className="text-[14px] text-[#52525B] mt-1">
          Validasi email institusi <strong>.ac.id</strong> melalui token OTP
          kriptografi HMAC-SHA256 untuk membuka etalase jasa dan melamar proyek.
        </p>
      </div>

      <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-6">
        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: DATA AKADEMIK & EMAIL .AC.ID */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="verify-univ"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Perguruan Tinggi
                </label>
                <select
                  id="verify-univ"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] outline-none"
                >
                  {UNIVERSITIES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="verify-major"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Program Studi / Jurusan
                </label>
                <input
                  id="verify-major"
                  type="text"
                  required
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="Contoh: Psikologi / Ilmu Komputer"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="verify-nim"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  NIM / NPM Mahasiswa
                </label>
                <input
                  id="verify-nim"
                  type="text"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="105224029"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] tabular-nums outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Email Resmi Kampus (.ac.id)
                </label>
                <input
                  id="student-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@student.universitaspertamina.ac.id"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] outline-none"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/15 flex items-start gap-2.5 text-[12px] text-[#52525B]">
              <ShieldCheck className="w-4 h-4 text-[#0F9D6E] shrink-0 mt-0.5" />
              <span>
                Server membangkitkan token OTP 6-digit bertanda tangan{' '}
                <strong>HMAC-SHA256</strong> tanpa mengekspos secret key ke
                klien.
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] transition-colors disabled:opacity-50"
            >
              {isLoading
                ? 'Mengirim Token OTP...'
                : 'Kirim Kode Verifikasi OTP (.ac.id)'}
            </button>
          </form>
        )}

        {/* STEP 2: 6-DIGIT HMAC OTP VERIFICATION */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div className="text-center space-y-1.5">
              <span className="text-[13px] text-[#52525B] block">
                Kode 6-digit OTP telah dikirimkan ke:
              </span>
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#EFECE6] text-[#141416] font-mono text-[12.5px] font-semibold">
                {email}
              </span>
            </div>

            {demoOtp && (
              <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#D97706]/25 text-[12.5px] text-[#92400E] space-y-1">
                <p className="font-semibold">
                  Simulasi Evaluasi Akademik (Kriptografi &amp; PAW):
                </p>
                <p>
                  Kode OTP 6-digit server:{' '}
                  <strong className="font-mono text-[13.5px] bg-white px-2 py-0.5 rounded-lg text-[#141416]">
                    {demoOtp}
                  </strong>
                </p>
                {tokenPreview && (
                  <p className="font-mono text-[11px] opacity-80">
                    HMAC Digest Prefix: {tokenPreview}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[12.5px] font-semibold text-[#141416] block text-center">
                Masukkan 6-Digit Kode Verifikasi
              </label>
              <div className="flex justify-center gap-2 sm:gap-3">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`otp-input-${idx}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    aria-label={`Digit OTP ke-${idx + 1}`}
                    className="w-11 h-13 sm:w-12 sm:h-14 text-center font-mono font-bold text-[18px] neu-inset rounded-2xl text-[#141416] focus:bg-white focus:ring-2 focus:ring-[#141416]/25 outline-none"
                  />
                ))}
              </div>
              <div className="flex justify-between items-center text-[11.5px] text-[#78716C] pt-1">
                <span>
                  Sisa percobaan: <strong>{attemptsLeft} kali</strong>
                </span>
                <span>Berlaku 15 menit</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={isLoading || attemptsLeft <= 0}
                className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] transition-colors disabled:opacity-50"
              >
                {isLoading
                  ? 'Memverifikasi HMAC...'
                  : 'Verifikasi & Aktifkan Status Mahasiswa 🎓'}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full py-2 text-[12.5px] font-medium text-[#78716C] hover:text-[#141416]"
              >
                Ubah Data / Email Kampus
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: VERIFIED SUCCESS */}
        {step === 3 && (
          <div className="text-center space-y-4 py-4">
            <div className="flex justify-center">
              <VerifiedBadge
                size="md"
                label="Mahasiswa Aktif Terverifikasi"
                campusDomain={email.split('@')[1]}
              />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-editorial text-[32px] leading-tight text-[#141416]">
                Selamat! Identitas Kampus Terverifikasi
              </h2>
              <p className="text-[13.5px] text-[#52525B] max-w-md mx-auto">
                {university} · {major} (NIM {nim}). Kamu kini dapat membuka
                etalase jasa dan mengajukan proposal di Sealed Proposal Vault.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/etalase-saya"
                className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
              >
                Buka Etalase Jasa Saya →
              </Link>
              <Link
                href="/cari-proyek"
                className="px-6 py-3 rounded-full bg-[#EFECE6] text-[#141416] text-[13.5px] font-semibold"
              >
                Lihat Bursa Proyek
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default VerifyStudentWizard;
