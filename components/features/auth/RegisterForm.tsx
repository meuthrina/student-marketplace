'use client';

import React, { useState, useActionState, useId } from 'react';
import Link from 'next/link';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { registerAction } from '@/app/(auth)/actions';

/**
 * RegisterForm — Unified Account Registration (Warm Soft-Neumorphism)
 *
 * Tetap menggunakan Server Action `registerAction` (`app/(auth)/actions.ts`)
 * dan validasi Zod `skemaRegister` (`lib/skema.ts` — fullName, email, password, confirmPassword).
 */
export function RegisterForm() {
  const [status, formAction, isPending] = useActionState(registerAction, {});
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const calculateStrength = (pass: string) => {
    if (!pass) {
      return {
        score: 0,
        label: 'Minimal 8 karakter',
        color: 'bg-[#D6D0C4]',
      };
    }
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score += 1;
    if (/\d/.test(pass)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pass)) score += 1;

    switch (score) {
      case 1:
        return {
          score: 1,
          label: 'Lemah — tambahkan variasi karakter',
          color: 'bg-[#E05A47]',
        };
      case 2:
        return {
          score: 2,
          label: 'Cukup — padukan huruf & angka',
          color: 'bg-[#D97706]',
        };
      case 3:
        return {
          score: 3,
          label: 'Kuat — siap digunakan',
          color: 'bg-[#0F9D6E]',
        };
      case 4:
        return {
          score: 4,
          label: 'Sangat Kuat — proteksi maksimal',
          color: 'bg-[#065F46]',
        };
      default:
        return {
          score: 0,
          label: 'Minimal 8 karakter',
          color: 'bg-[#D6D0C4]',
        };
    }
  };

  const strength = calculateStrength(password);
  const strengthId = useId();

  return (
    <form action={formAction} className="space-y-4 w-full">
      {status.pesan && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{status.pesan}</span>
        </div>
      )}

      {/* Field 1: Nama Lengkap */}
      <div>
        <label
          htmlFor="fullName"
          className="text-[12px] font-semibold text-[#141416] block mb-1"
        >
          Nama Lengkap
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          autoComplete="name"
          defaultValue={status.nilai?.fullName}
          aria-invalid={Boolean(status.galat?.fullName)}
          aria-describedby={
            status.galat?.fullName ? 'galat-fullName' : undefined
          }
          placeholder="Contoh: Nadia Kusuma"
          className={`w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
            status.galat?.fullName ? 'ring-2 ring-[#E05A47]' : ''
          }`}
        />
        {status.galat?.fullName?.[0] && (
          <p
            id="galat-fullName"
            className="text-[12px] text-[#E05A47] font-medium mt-1"
          >
            {status.galat.fullName[0]}
          </p>
        )}
      </div>

      {/* Field 2: Email */}
      <div>
        <label
          htmlFor="reg-email"
          className="text-[12px] font-semibold text-[#141416] block mb-1"
        >
          Email
        </label>
        <input
          id="reg-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={status.nilai?.email}
          aria-invalid={Boolean(status.galat?.email)}
          aria-describedby={
            status.galat?.email ? 'galat-reg-email' : undefined
          }
          placeholder="nama@email.com atau nama@kampus.ac.id"
          className={`w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
            status.galat?.email ? 'ring-2 ring-[#E05A47]' : ''
          }`}
        />
        <p className="text-[11.5px] text-[#78716C] mt-1">
          Gunakan email umum atau langsung domain{' '}
          <strong className="text-[#0F9D6E]">.ac.id</strong> untuk lanjut
          verifikasi mahasiswa.
        </p>
        {status.galat?.email?.[0] && (
          <p
            id="galat-reg-email"
            className="text-[12px] text-[#E05A47] font-medium mt-1"
          >
            {status.galat.email[0]}
          </p>
        )}
      </div>

      {/* Field 3: Kata Sandi */}
      <div>
        <label
          htmlFor="reg-password"
          className="text-[12px] font-semibold text-[#141416] block mb-1"
        >
          Kata Sandi
        </label>
        <div className="relative">
          <input
            id="reg-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(status.galat?.password)}
            aria-describedby={`${strengthId} ${
              status.galat?.password ? 'galat-reg-password' : ''
            }`}
            placeholder="Minimal 8 karakter"
            className={`w-full neu-inset rounded-2xl px-4 py-3 pr-11 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
              status.galat?.password ? 'ring-2 ring-[#E05A47]' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
            }
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141416] p-1"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Password Strength Indicator */}
        <div id={strengthId} className="space-y-1 pt-2">
          <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-full rounded-full transition-all duration-300 ${
                  strength.score >= step ? strength.color : 'bg-[#D6D0C4]/50'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#78716C]">
            <span>{strength.label}</span>
            <span className="font-semibold text-[#141416] tabular-nums">
              {strength.score}/4
            </span>
          </div>
        </div>

        {status.galat?.password?.[0] && (
          <p
            id="galat-reg-password"
            className="text-[12px] text-[#E05A47] font-medium mt-1"
          >
            {status.galat.password[0]}
          </p>
        )}
      </div>

      {/* Field 4: Konfirmasi Kata Sandi */}
      <div>
        <label
          htmlFor="confirmPassword"
          className="text-[12px] font-semibold text-[#141416] block mb-1"
        >
          Ulangi Kata Sandi
        </label>
        <div className="relative">
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            required
            minLength={8}
            autoComplete="new-password"
            aria-invalid={Boolean(status.galat?.confirmPassword)}
            aria-describedby={
              status.galat?.confirmPassword ? 'galat-confirmPassword' : undefined
            }
            placeholder="Ketik ulang kata sandi"
            className={`w-full neu-inset rounded-2xl px-4 py-3 pr-11 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
              status.galat?.confirmPassword ? 'ring-2 ring-[#E05A47]' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword
                ? 'Sembunyikan konfirmasi kata sandi'
                : 'Tampilkan konfirmasi kata sandi'
            }
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141416] p-1"
          >
            {showConfirmPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
        {status.galat?.confirmPassword?.[0] && (
          <p
            id="galat-confirmPassword"
            className="text-[12px] text-[#E05A47] font-medium mt-1"
          >
            {status.galat.confirmPassword[0]}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3.5 px-6 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] inline-flex items-center justify-center shadow-sm transition-all disabled:opacity-50 mt-2"
      >
        {isPending ? 'Mendaftarkan Akun...' : 'Buat Akun Studance'}
      </button>

      <div className="text-center text-[13px] text-[#52525B] pt-2">
        Sudah punya akun?{' '}
        <Link href="/masuk" className="font-semibold text-[#141416] underline">
          Masuk
        </Link>
      </div>
    </form>
  );
}

export default RegisterForm;
