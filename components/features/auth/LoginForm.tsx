'use client';

import React, { useState, useActionState, useTransition } from 'react';
import Link from 'next/link';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { loginAction, demoQuickLoginAction } from '@/app/(auth)/actions';

export interface LoginFormProps {
  /** Apakah blok 3 akun demo diizinkan tampil (hanya true di mode development/testing) */
  showDemoAccounts?: boolean;
  /** Pesan informasi pengalihan halaman (opsional) */
  loginNotice?: string;
}

/**
 * LoginForm — Unified Account Login + Dev/Test Quick Access
 *
 * Tetap menggunakan Server Action `loginAction` yang memvalidasi masukan via `skemaLogin` (`lib/skema.ts`).
 * Blok 3 Akun Demo (`user`, `mahasiswa`, `admin`) hanya dirender bila `showDemoAccounts === true`.
 */
export function LoginForm({
  showDemoAccounts = false,
  loginNotice,
}: LoginFormProps) {
  const [status, formAction, isPending] = useActionState(loginAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const [isDemoPending, startDemoTransition] = useTransition();

  const handleQuickDemo = (accountKey: 'user' | 'mahasiswa' | 'admin') => {
    startDemoTransition(async () => {
      await demoQuickLoginAction(accountKey);
    });
  };

  return (
    <div className="space-y-5 w-full">
      {loginNotice && (
        <div className="p-3.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] text-[12.5px] font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{loginNotice}</span>
        </div>
      )}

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

      <form action={formAction} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="text-[12px] font-semibold text-[#141416] block mb-1"
          >
            Email Akun
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={status.nilai?.email ?? ''}
            aria-invalid={Boolean(status.galat?.email)}
            aria-describedby={status.galat?.email ? 'galat-email' : undefined}
            placeholder="nama@email.com atau nama@kampus.ac.id"
            className={`w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
              status.galat?.email ? 'ring-2 ring-[#E05A47]' : ''
            }`}
          />
          {status.galat?.email?.[0] && (
            <p
              id="galat-email"
              className="text-[12px] text-[#E05A47] font-medium mt-1"
            >
              {status.galat.email[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="text-[12px] font-semibold text-[#141416] block mb-1"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              aria-invalid={Boolean(status.galat?.password)}
              aria-describedby={
                status.galat?.password ? 'galat-password' : undefined
              }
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
          {status.galat?.password?.[0] && (
            <p
              id="galat-password"
              className="text-[12px] text-[#E05A47] font-medium mt-1"
            >
              {status.galat.password[0]}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending || isDemoPending}
          className="w-full py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold hover:bg-[#27272A] transition-colors disabled:opacity-50"
        >
          {isPending ? 'Memproses Masuk...' : 'Masuk'}
        </button>
      </form>

      {/* Quick Testing Demo Accounts — HANYA pada mode development/testing */}
      {showDemoAccounts && (
        <div className="pt-4 border-t border-[#141416]/10 space-y-2.5">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#78716C] text-center">
            Akses Cepat Testing (Dev / Test Mode)
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={isDemoPending || isPending}
              onClick={() => handleQuickDemo('user')}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-[#EFECE6] hover:bg-[#E6E1D6] text-[12.5px] font-semibold text-[#141416] flex items-center justify-between transition-colors disabled:opacity-50"
            >
              <span>User Umum (Belum Verif)</span>
              <span className="text-[11px] font-mono text-[#52525B]">
                user@gmail.com / User1234!
              </span>
            </button>
            <button
              type="button"
              disabled={isDemoPending || isPending}
              onClick={() => handleQuickDemo('mahasiswa')}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-[#E6F7F1] hover:bg-[#D1FAE5] text-[12.5px] font-semibold text-[#0F9D6E] flex items-center justify-between transition-colors disabled:opacity-50"
            >
              <span>🎓 Mahasiswa Terverifikasi</span>
              <span className="text-[11px] font-mono">
                alya.putri@...ac.id / Mahasiswa123!
              </span>
            </button>
            <button
              type="button"
              disabled={isDemoPending || isPending}
              onClick={() => handleQuickDemo('admin')}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-[#141416] hover:bg-[#27272A] text-[12.5px] font-semibold text-[#F7F6F2] flex items-center justify-between transition-colors disabled:opacity-50"
            >
              <span>🛡️ Administrator</span>
              <span className="text-[11px] font-mono text-white/75">
                admin@studance.id / Admin123!
              </span>
            </button>
          </div>
        </div>
      )}

      <p className="text-center text-[13px] text-[#52525B]">
        Belum punya akun?{' '}
        <Link href="/daftar" className="font-semibold text-[#141416] underline">
          Daftar sekarang
        </Link>
      </p>
    </div>
  );
}

export default LoginForm;
