'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  GraduationCap,
  Clock,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';

export interface ServicePackageDetail {
  id: string;
  tier: 'BASIC' | 'STANDARD' | 'PREMIUM';
  name: string;
  description: string;
  priceIdr: number;
  deliveryDays: number;
  maxRevisions: number;
}

export interface ServiceDetailClientProps {
  service: {
    id: string;
    title: string;
    category: string;
    description: string;
    status: string;
    providerId: string;
    providerName: string;
    providerCampus: string | null;
    providerAvailable: boolean;
    providerHeadline: string | null;
    packages: ServicePackageDetail[];
  };
  currentUserId: string | null;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ServiceDetailClient({
  service,
  currentUserId,
}: ServiceDetailClientProps) {
  const router = useRouter();
  const [selectedPkgId, setSelectedPkgId] = useState(service.packages[0]?.id ?? '');
  const [requestScopeText, setRequestScopeText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedPkg = service.packages.find((p) => p.id === selectedPkgId) ?? service.packages[0];
  const isOwner = currentUserId !== null && currentUserId === service.providerId;

  const handleRequestScope = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentUserId) {
      router.push('/masuk?notice=Silakan+masuk+untuk+mengirim+Request+Scope.');
      return;
    }

    if (requestScopeText.trim().length < 20) {
      setError('Rincian Request Scope minimal 20 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/v1/jasa/${service.id}/request-scope`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          servicePackageId: selectedPkg?.id,
          requestScopeText: requestScopeText.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        detail?: string;
        threadId?: string;
      } | null;

      if (!response.ok) {
        setError(data?.detail || 'Gagal mengirim Request Scope.');
        return;
      }

      setSuccess('Request Scope berhasil dikirim ke penyedia jasa. Mengalihkan ke /chat...');
      setRequestScopeText('');
      router.push('/chat');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server. Coba beberapa saat lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckout = async () => {
    if (!selectedPkg) return;
    setError('');
    setSuccess('');

    if (!currentUserId) {
      router.push('/masuk?notice=Silakan+masuk+untuk+memesan+layanan+jasa.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/v1/pesanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: 'SERVICE',
          serviceId: service.id,
          servicePackageId: selectedPkg.id,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        detail?: string;
        id?: string;
      } | null;

      if (!response.ok) {
        setError(data?.detail || 'Gagal melakukan checkout pesanan.');
        return;
      }

      setSuccess('Pesanan berhasil dibuat dengan Proteksi Dana! Mengalihkan ke /pesanan...');
      router.push('/pesanan');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server pemesanan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <Link
        href="/cari-jasa"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#52525B] hover:text-[#141416]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog Jasa
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Info Layanan */}
        <div className="lg:col-span-2 space-y-6">
          <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[12px] font-semibold">
                {service.category}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-[12px] font-semibold ${
                  service.providerAvailable
                    ? 'bg-[#E6F7F1] text-[#0F9D6E]'
                    : 'bg-[#FEE2E2] text-[#E05A47]'
                }`}
              >
                {service.providerAvailable ? 'Tersedia (Aktif)' : 'Sedang Sibuk'}
              </span>
            </div>

            <h1 className="font-editorial text-[34px] sm:text-[42px] leading-tight text-[#141416]">
              {service.title}
            </h1>

            <div className="flex items-center gap-3 pt-1 pb-2 border-b border-[#141416]/8">
              <div className="w-10 h-10 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center font-bold text-[13px]">
                {service.providerName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#141416] inline-flex items-center gap-1.5">
                  {service.providerName}
                  <GraduationCap className="w-4 h-4 text-[#0F9D6E]" />
                </p>
                <p className="text-[12.5px] text-[#52525B]">
                  {service.providerCampus || 'Mahasiswa Aktif Terverifikasi'}
                  {service.providerHeadline ? ` · ${service.providerHeadline}` : ''}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-[15px] font-semibold text-[#141416]">Deskripsi Layanan</h2>
              <p className="text-[14px] text-[#52525B] leading-relaxed whitespace-pre-line">
                {service.description}
              </p>
            </div>
          </div>

          {/* Form Request Scope Pra-Checkout */}
          {!isOwner && (
            <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#141416]" />
                <h2 className="text-[18px] font-bold text-[#141416]">
                  Diskusi &amp; Request Scope Pra-Checkout
                </h2>
              </div>
              <p className="text-[13px] text-[#52525B]">
                Sampaikan kebutuhan proyekmu sebelum checkout. Pesan akan membuka utas diskusi di{' '}
                <code>/chat</code>.
              </p>

              <form onSubmit={(e) => void handleRequestScope(e)} className="space-y-3">
                <div>
                  <label
                    htmlFor="request-scope-text"
                    className="text-[12px] font-semibold text-[#141416] block mb-1"
                  >
                    Rincian Kebutuhan (Minimal 20 Karakter)
                  </label>
                  <textarea
                    id="request-scope-text"
                    rows={4}
                    required
                    minLength={20}
                    maxLength={2000}
                    value={requestScopeText}
                    onChange={(e) => setRequestScopeText(e.target.value)}
                    placeholder="Jelaskan ruang lingkup pekerjaan, target audiens, atau tenggat waktu yang diharapkan..."
                    className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] text-[#141416] outline-none focus:bg-white focus:ring-2 focus:ring-[#141416]/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[13.5px] font-semibold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Mengirim...' : 'Kirim Request Scope ke /chat'}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Paket & Checkout */}
        <aside className="space-y-4">
          <div className="neu-surface rounded-[28px] p-6 space-y-5 sticky top-24">
            <h2 className="text-[16px] font-bold text-[#141416]">Pilih Paket Layanan</h2>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[#EFECE6]">
              {service.packages.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`py-2 rounded-full text-[11.5px] font-semibold transition-colors ${
                    selectedPkg?.id === pkg.id
                      ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
                      : 'text-[#52525B] hover:text-[#141416]'
                  }`}
                >
                  {pkg.tier}
                </button>
              ))}
            </div>

            {selectedPkg && (
              <div className="space-y-4">
                <div>
                  <p className="text-[15px] font-bold text-[#141416]">{selectedPkg.name}</p>
                  <p className="text-[26px] font-bold text-[#141416] tabular-nums mt-1">
                    {formatIdr(selectedPkg.priceIdr)}
                  </p>
                </div>

                <p className="text-[13px] text-[#52525B] leading-relaxed">
                  {selectedPkg.description}
                </p>

                <div className="flex items-center gap-4 text-[12.5px] text-[#52525B] pt-2 border-t border-[#141416]/8">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {selectedPkg.deliveryDays} hari kerja
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4" />
                    {selectedPkg.maxRevisions}x revisi
                  </span>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12px] font-medium flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div
                    role="status"
                    className="p-3 rounded-2xl bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-medium"
                  >
                    {success}
                  </div>
                )}

                {isOwner ? (
                  <Link
                    href="/etalase-saya"
                    className="block w-full py-3 rounded-full bg-[#EFECE6] text-center text-[#141416] text-[13.5px] font-semibold"
                  >
                    Kelola di Etalase Saya
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleCheckout()}
                    className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[14px] font-semibold transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Memproses...' : 'Pesan dengan Proteksi Dana'}
                  </button>
                )}

                <p className="text-[11.5px] text-[#78716C] flex items-start gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0F9D6E] shrink-0 mt-0.5" />
                  <span>
                    Dana ditahan sementara di buku besar Studance hingga kamu klik{' '}
                    <strong>ACC / Approve</strong>.
                  </span>
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ServiceDetailClient;
