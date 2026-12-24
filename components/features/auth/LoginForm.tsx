'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export interface LoginFormProps {
  loginNotice?: string;
}

/**
 * LoginForm — Unified Account Login terhubung ke Better Auth (`/api/auth/sign-in/email`).
 */
export function LoginForm({ loginNotice }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Masukkan alamat email yang valid.';
    }
    if (!password || password.length < 8) {
      next.password = 'Kata sandi minimal 8 karakter.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setIsPending(true);
    try {
      const response = await fetch('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          message?: string;
          detail?: string;
        } | null;
        if (response.status === 429) {
          setFormError(
            'Terlalu banyak percobaan masuk. Silakan tunggu beberapa saat lalu coba kembali.'
          );
        } else {
          setFormError(
            payload?.message ||
              payload?.detail ||
              'Email atau kata sandi tidak cocok. Silakan periksa kembali.'
          );
        }
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setFormError('Tidak dapat menghubungi server autentikasi. Coba beberapa saat lagi.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-5 w-full">
      {loginNotice && (
        <div className="p-3.5 rounded-2xl bg-[#FEF3C7] text-[#92400E] text-[12.5px] font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{loginNotice}</span>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="text-[12px] font-semibold text-[#141416] block mb-1"
          >
            Email Akun
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'galat-login-email' : undefined}
            placeholder="nama@email.com atau nama@kampus.ac.id"
            className={`w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
              fieldErrors.email ? 'ring-2 ring-[#E05A47]' : ''
            }`}
          />
          {fieldErrors.email && (
            <p
              id="galat-login-email"
              className="text-[12px] text-[#E05A47] font-medium mt-1"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="text-[12px] font-semibold text-[#141416] block mb-1"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? 'galat-login-password' : undefined
              }
              placeholder="Minimal 8 karakter"
              className={`w-full neu-inset rounded-2xl px-4 py-3 pr-11 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
                fieldErrors.password ? 'ring-2 ring-[#E05A47]' : ''
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
              }
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141416] p-1 focus-visible:outline-2 focus-visible:outline-[#141416] rounded-md"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p
              id="galat-login-password"
              className="text-[12px] text-[#E05A47] font-medium mt-1"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold hover:bg-[#27272A] transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
        >
          {isPending ? 'Memproses Masuk...' : 'Masuk'}
        </button>
      </form>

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
