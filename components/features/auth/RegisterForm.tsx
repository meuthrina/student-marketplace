'use client';

import React, { useState, useId } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

/**
 * RegisterForm — Unified Account Registration (USER, UNVERIFIED)
 * Terhubung langsung ke Better Auth (`/api/auth/sign-up/email`).
 */
export function RegisterForm() {
  const router = useRouter();
  const strengthId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const calculateStrength = (pass: string) => {
    if (!pass) {
      return { score: 0, label: 'Minimal 8 karakter', color: 'bg-[#D6D0C4]' };
    }
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score += 1;
    if (/\d/.test(pass)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pass)) score += 1;

    switch (score) {
      case 1:
        return { score: 1, label: 'Lemah — tambahkan variasi karakter', color: 'bg-[#E05A47]' };
      case 2:
        return { score: 2, label: 'Cukup — padukan huruf & angka', color: 'bg-[#D97706]' };
      case 3:
        return { score: 3, label: 'Kuat — siap digunakan', color: 'bg-[#0F9D6E]' };
      case 4:
        return { score: 4, label: 'Sangat Kuat — proteksi maksimal', color: 'bg-[#065F46]' };
      default:
        return { score: 0, label: 'Minimal 8 karakter', color: 'bg-[#D6D0C4]' };
    }
  };

  const strength = calculateStrength(password);

  const validate = () => {
    const next: typeof fieldErrors = {};
    if (name.trim().length < 3) {
      next.name = 'Nama lengkap minimal 3 karakter.';
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Masukkan alamat email yang valid.';
    }
    if (password.length < 8) {
      next.password = 'Kata sandi minimal 8 karakter.';
    } else if (password.length > 128) {
      next.password = 'Kata sandi maksimal 128 karakter.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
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
      const response = await fetch('/api/auth/sign-up/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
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
          setFormError('Terlalu banyak permintaan pendaftaran. Silakan tunggu sebentar.');
        } else {
          setFormError(
            payload?.message ||
              payload?.detail ||
              'Pendaftaran gagal. Email mungkin sudah terdaftar.'
          );
        }
        return;
      }

      router.push('/verifikasi-mahasiswa');
      router.refresh();
    } catch {
      setFormError('Tidak dapat menghubungi server autentikasi. Coba beberapa saat lagi.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4 w-full">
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

      {/* Field 1: Nama Lengkap */}
      <div>
        <label
          htmlFor="reg-name"
          className="text-[12px] font-semibold text-[#141416] block mb-1"
        >
          Nama Lengkap
        </label>
        <input
          id="reg-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? 'galat-reg-name' : undefined}
          placeholder="Contoh: Nadia Kusuma"
          className={`w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
            fieldErrors.name ? 'ring-2 ring-[#E05A47]' : ''
          }`}
        />
        {fieldErrors.name && (
          <p id="galat-reg-name" className="text-[12px] text-[#E05A47] font-medium mt-1">
            {fieldErrors.name}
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? 'galat-reg-email' : 'hint-reg-email'}
          placeholder="nama@email.com atau nama@kampus.ac.id"
          className={`w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
            fieldErrors.email ? 'ring-2 ring-[#E05A47]' : ''
          }`}
        />
        <p id="hint-reg-email" className="text-[11.5px] text-[#78716C] mt-1">
          Gunakan email umum atau langsung domain{' '}
          <strong className="text-[#0F9D6E]">.ac.id</strong> untuk lanjut
          verifikasi mahasiswa.
        </p>
        {fieldErrors.email && (
          <p id="galat-reg-email" className="text-[12px] text-[#E05A47] font-medium mt-1">
            {fieldErrors.email}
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
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={`${strengthId}${fieldErrors.password ? ' galat-reg-password' : ''}`}
            placeholder="Minimal 8 karakter"
            className={`w-full neu-inset rounded-2xl px-4 py-3 pr-11 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
              fieldErrors.password ? 'ring-2 ring-[#E05A47]' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141416] p-1 focus-visible:outline-2 focus-visible:outline-[#141416] rounded-md"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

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

        {fieldErrors.password && (
          <p id="galat-reg-password" className="text-[12px] text-[#E05A47] font-medium mt-1">
            {fieldErrors.password}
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
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={
              fieldErrors.confirmPassword ? 'galat-confirmPassword' : undefined
            }
            placeholder="Ketik ulang kata sandi"
            className={`w-full neu-inset rounded-2xl px-4 py-3 pr-11 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20 transition-all ${
              fieldErrors.confirmPassword ? 'ring-2 ring-[#E05A47]' : ''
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
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141416] p-1 focus-visible:outline-2 focus-visible:outline-[#141416] rounded-md"
          >
            {showConfirmPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
        {fieldErrors.confirmPassword && (
          <p
            id="galat-confirmPassword"
            className="text-[12px] text-[#E05A47] font-medium mt-1"
          >
            {fieldErrors.confirmPassword}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3.5 px-6 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] font-semibold text-[14px] inline-flex items-center justify-center shadow-sm transition-all disabled:opacity-50 mt-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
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
