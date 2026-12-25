'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  AlertCircle,
  ShieldCheck,
  Mail,
  Upload,
  Clock,
  XCircle,
} from 'lucide-react';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { parseProblemMessage } from '@/lib/api/client-error';

export interface VerifyStudentWizardProps {
  initialUser: {
    email: string;
    studentStatus: 'UNVERIFIED' | 'PENDING_VALIDATION' | 'VERIFIED' | 'REJECTED';
    campusDomain: string | null;
    campusName: string | null;
  };
}

const STATUS_BADGE: Record<
  VerifyStudentWizardProps['initialUser']['studentStatus'],
  { label: string; className: string }
> = {
  UNVERIFIED: {
    label: 'Belum Terverifikasi',
    className: 'bg-[#EFECE6] text-[#52525B]',
  },
  PENDING_VALIDATION: {
    label: 'Menunggu Validasi Admin',
    className: 'bg-[#FEF3C7] text-[#92400E]',
  },
  VERIFIED: {
    label: 'Mahasiswa Aktif Terverifikasi',
    className: 'bg-[#E6F7F1] text-[#0F9D6E]',
  },
  REJECTED: {
    label: 'Verifikasi Ditolak — Ajukan Ulang',
    className: 'bg-[#FEE2E2] text-[#E05A47]',
  },
};

/**
 * VerifyStudentWizard — Verifikasi Mahasiswa Hibrida (K-08)
 * - Jalur Utama: OTP .ac.id -> POST /api/v1/verifikasi/otp (HMAC-SHA256, TTL 15 menit)
 * - Jalur Cadangan: Foto KTM -> POST /api/v1/verifikasi/ktm (multipart/form-data, AES-256-GCM)
 */
export function VerifyStudentWizard({ initialUser }: VerifyStudentWizardProps) {
  const router = useRouter();
  const [studentStatus, setStudentStatus] = useState(initialUser.studentStatus);
  const [method, setMethod] = useState<'OTP' | 'KTM'>('OTP');

  // State OTP .ac.id
  const [otpStep, setOtpStep] = useState<'REQUEST' | 'VERIFY'>('REQUEST');
  const [campusEmail, setCampusEmail] = useState(
    initialUser.email.toLowerCase().endsWith('.ac.id') ? initialUser.email : ''
  );
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [emailDelivery, setEmailDelivery] = useState<{
    sent: boolean;
    fallback: boolean;
    message: string;
  } | null>(null);

  // State KTM Manual
  const [campusName, setCampusName] = useState(initialUser.campusName ?? '');
  const [campusDomain, setCampusDomain] = useState(initialUser.campusDomain ?? '');
  const [nim, setNim] = useState('');
  const [ktmFile, setKtmFile] = useState<File | null>(null);

  // Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const badge = STATUS_BADGE[studentStatus];

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevOtpHint('');
    setEmailDelivery(null);

    const trimmedEmail = campusEmail.trim().toLowerCase();
    if (!trimmedEmail.endsWith('.ac.id')) {
      setError('Email wajib menggunakan domain kampus resmi berakhiran .ac.id.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/v1/verifikasi/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REQUEST',
          campusEmail: trimmedEmail,
        }),
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Gagal mengirim kode OTP.'
        );
        setError(parsedError.message);
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        message?: string;
        devOtpCode?: string;
        emailDelivery?: {
          sent: boolean;
          fallback: boolean;
          message: string;
        };
      } | null;

      if (data?.devOtpCode) {
        setDevOtpHint(data.devOtpCode);
      }
      if (data?.emailDelivery) {
        setEmailDelivery(data.emailDelivery);
      } else {
        setEmailDelivery({
          sent: true,
          fallback: false,
          message: data?.message || 'Kode OTP 6-digit telah dibuat.',
        });
      }
      setSuccessMsg(data?.message || 'Kode OTP 6-digit telah dibuat.');
      setOtpStep('VERIFY');
    } catch {
      setError('Tidak dapat menghubungi server verifikasi OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanCode = otpCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError('Masukkan 6 digit kode OTP angka.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/v1/verifikasi/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'VERIFY',
          campusEmail: campusEmail.trim().toLowerCase(),
          otpCode: cleanCode,
        }),
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Kode OTP tidak valid atau kedaluwarsa.'
        );
        setError(parsedError.message);
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      setStudentStatus('VERIFIED');
      setSuccessMsg(data?.message || 'Verifikasi email kampus berhasil.');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server verifikasi OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadKtm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!ktmFile) {
      setError('Pilih berkas foto/PDF KTM terlebih dahulu.');
      return;
    }

    const formData = new FormData();
    formData.append('ktmFile', ktmFile);
    formData.append('campusName', campusName.trim());
    formData.append('campusDomain', campusDomain.trim().toLowerCase());
    formData.append('nim', nim.trim());

    setIsLoading(true);
    try {
      const response = await fetch('/api/v1/verifikasi/ktm', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Gagal mengunggah berkas KTM. Pastikan format .pdf/.png/.jpg.'
        );
        setError(parsedError.message);
        return;
      }

      setStudentStatus('PENDING_VALIDATION');
      setSuccessMsg(
        'Pengajuan KTM terenkripsi berhasil masuk antrean validasi Admin.'
      );
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server unggah KTM.');
    } finally {
      setIsLoading(false);
    }
  };

  if (studentStatus === 'VERIFIED') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#E6F7F1] text-[#0F9D6E] flex items-center justify-center mx-auto">
          <BadgeCheck className="w-8 h-8" />
        </div>
        <div className="flex justify-center">
          <VerifiedBadge
            size="md"
            label="Mahasiswa Aktif Terverifikasi"
            campusDomain={initialUser.campusDomain ?? campusEmail.split('@')[1]}
          />
        </div>
        <h1 className="font-editorial text-[36px] leading-tight text-[#141416]">
          Status Mahasiswa Terverifikasi
        </h1>
        <p className="text-[14px] text-[#52525B]">
          {initialUser.campusName || campusName || initialUser.campusDomain || 'Kampus .ac.id'}
          . Kamu dapat membuka etalase jasa dan melamar proyek di Studance.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/etalase-saya"
            className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
          >
            Buka Etalase Jasa Saya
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
    <div className="max-w-2xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Verifikasi Akademik Hibrida
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight mt-1 text-[#141416]">
          Verifikasi Status Mahasiswa
        </h1>
        <p className="text-[14px] text-[#52525B] mt-1">
          Pilih jalur cepat <strong>OTP email kampus (.ac.id)</strong> atau jalur
          cadangan <strong>unggah foto KTM terenkripsi</strong>.
        </p>
        <div className="mt-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${badge.className}`}
          >
            {studentStatus === 'PENDING_VALIDATION' && <Clock className="w-3.5 h-3.5" />}
            {studentStatus === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
            Status saat ini: {badge.label}
          </span>
        </div>
      </div>

      {/* Pilihan Metode */}
      <div
        role="tablist"
        aria-label="Metode Verifikasi Mahasiswa"
        className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#EFECE6] border border-[#141416]/5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={method === 'OTP'}
          onClick={() => {
            setMethod('OTP');
            setError('');
          }}
          className={`py-2.5 px-4 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            method === 'OTP'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>OTP .ac.id</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === 'KTM'}
          onClick={() => {
            setMethod('KTM');
            setError('');
          }}
          className={`py-2.5 px-4 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            method === 'KTM'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Foto KTM</span>
        </button>
      </div>

      <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-5">
        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && !emailDelivery?.fallback && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-2xl bg-[#E6F7F1] text-[#0F9D6E] text-[12.5px] font-medium flex items-start gap-2"
          >
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {emailDelivery?.sent
                ? `Kode OTP telah dikirim ke email kampus (${campusEmail || '.ac.id'}). ${emailDelivery.message}`
                : successMsg}
            </span>
          </div>
        )}

        {emailDelivery?.fallback && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-2xl bg-[#FEF3C7] border border-[#D97706]/25 text-[#92400E] text-[12.5px] space-y-2"
          >
            <div className="flex items-start gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Pengiriman email sedang terkendala atau berjalan pada mode sandbox.{' '}
                {emailDelivery.message}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 pl-6">
              <button
                type="button"
                onClick={() => {
                  setMethod('KTM');
                  setError('');
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[12px] font-semibold"
              >
                Gunakan Verifikasi KTM
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpStep('REQUEST');
                  setEmailDelivery(null);
                  setSuccessMsg('');
                }}
                className="px-3.5 py-1.5 rounded-full bg-white text-[#92400E] border border-[#D97706]/30 text-[12px] font-semibold"
              >
                Coba Kirim Ulang OTP
              </button>
            </div>
          </div>
        )}

        {method === 'OTP' ? (
          otpStep === 'REQUEST' ? (
            <form onSubmit={(e) => void handleRequestOtp(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="campus-email"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Email Resmi Kampus (.ac.id)
                </label>
                <input
                  id="campus-email"
                  type="email"
                  required
                  value={campusEmail}
                  onChange={(e) => setCampusEmail(e.target.value)}
                  placeholder="nama@student.universitaspertamina.ac.id"
                  aria-describedby="hint-campus-email"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20"
                />
                <p id="hint-campus-email" className="text-[11.5px] text-[#78716C] mt-1">
                  Server membangkitkan OTP 6-digit via CSPRNG yang disimpan sebagai
                  digest <strong>HMAC-SHA256</strong> (berlaku 15 menit).
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Mengirim OTP...' : 'Kirim Kode OTP (.ac.id)'}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
              {devOtpHint && (
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7] border border-[#D97706]/25 text-[12.5px] text-[#92400E]">
                  Mode pengembangan (tanpa SMTP) — kode OTP simulasi:{' '}
                  <strong className="font-mono bg-white px-2 py-0.5 rounded text-[#141416]">
                    {devOtpHint}
                  </strong>
                </div>
              )}

              <div>
                <label
                  htmlFor="otp-code"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Kode OTP 6-Digit
                </label>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[18px] tracking-[0.4em] text-center font-mono font-bold text-[#141416] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Memverifikasi...' : 'Verifikasi & Aktifkan Status Mahasiswa'}
                </button>
                <button
                  type="button"
                  onClick={() => setOtpStep('REQUEST')}
                  className="w-full py-2 text-[12.5px] font-medium text-[#78716C] hover:text-[#141416]"
                >
                  Ubah Email Kampus / Minta Ulang OTP
                </button>
              </div>
            </form>
          )
        ) : (
          <form onSubmit={(e) => void handleUploadKtm(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ktm-campus-name"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Nama Perguruan Tinggi
                </label>
                <input
                  id="ktm-campus-name"
                  type="text"
                  required
                  minLength={3}
                  value={campusName}
                  onChange={(e) => setCampusName(e.target.value)}
                  placeholder="Universitas Pertamina"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="ktm-campus-domain"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Domain Kampus (.ac.id)
                </label>
                <input
                  id="ktm-campus-domain"
                  type="text"
                  required
                  value={campusDomain}
                  onChange={(e) => setCampusDomain(e.target.value)}
                  placeholder="universitaspertamina.ac.id"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ktm-nim"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                NIM / Nomor Induk Mahasiswa
              </label>
              <input
                id="ktm-nim"
                type="text"
                required
                minLength={5}
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="105224029"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] tabular-nums outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20"
              />
            </div>

            <div>
              <label
                htmlFor="ktm-file"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                Berkas Foto / PDF KTM
              </label>
              <input
                id="ktm-file"
                type="file"
                required
                accept=".png,.jpg,.jpeg,.pdf"
                onChange={(e) => setKtmFile(e.target.files?.[0] ?? null)}
                aria-describedby="hint-ktm-file"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-[13px] text-[#141416] file:mr-3 file:rounded-full file:border-0 file:bg-[#141416] file:px-3.5 file:py-1.5 file:text-[12px] file:font-semibold file:text-[#F7F6F2]"
              />
              <p id="hint-ktm-file" className="text-[11.5px] text-[#78716C] mt-1">
                Format <code>.pdf</code>, <code>.png</code>, atau <code>.jpg</code> (maks. 5 MiB).
                Berkas diverifikasi magic bytes lalu dienkripsi{' '}
                <strong>AES-256-GCM</strong> di penyimpanan privat.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Mengunggah & Mengenkripsi...' : 'Kirim Pengajuan KTM'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default VerifyStudentWizard;
