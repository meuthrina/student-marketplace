'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  BadgeCheck,
  ShieldCheck,
} from 'lucide-react';
import { ServiceOffering } from '@/types';
import { useRole } from '@/contexts/RoleContext';
import { ServiceThumbnail } from './ServiceFolioPreview';
import { ServiceContactModal } from './ServiceContactModal';

export interface ServiceDetailClientProps {
  service: ServiceOffering;
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

function getInitials(name = ''): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST'
  );
}

/**
 * ServiceDetailClient — Detail Jasa Mahasiswa & Alur Request Scope Pra-Checkout
 *
 * Fitur:
 * - Pilihan paket Basic & Plus (Prioritas) dengan harga penuh Rupiah
 * - Tombol `Kirim Permintaan (Request Scope)`:
 *   - Jika Guest: otomatis mengarahkan ke `/masuk?notice=...`
 *   - Jika Login: membuka form brief & tenggat waktu, lalu mengarahkan ke `/pesanan` dengan banner sukses
 * - Tombol `Tanya Penyedia`: mengarahkan ke `/masuk` jika Guest, atau membuka modal/ruang diskusi jika Login
 */
export function ServiceDetailClient({ service }: ServiceDetailClientProps) {
  const router = useRouter();
  const { isAuthenticated } = useRole();

  const [tier, setTier] = useState<'Basic' | 'Plus'>('Basic');
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [brief, setBrief] = useState('');
  const [deadline, setDeadline] = useState('20 Des 2026');
  const [orderSuccessId, setOrderSuccessId] = useState('');
  const [contactOpen, setContactOpen] = useState(false);

  const plusPrice = service.plusPrice ?? Math.round(service.price * 1.75);
  const activePrice = tier === 'Plus' ? plusPrice : service.price;
  const durationLabel =
    service.durationLabel || `${service.durationDays} hari`;
  const scopeLabel = service.scopeLabel || 'Terbuka Umum';
  const deliverables =
    service.deliverables && service.deliverables.length > 0
      ? service.deliverables
      : [
          'Hasil kerja sesuai brief yang disepakati pada Request Scope',
          'File final rapi siap digunakan',
          '2x revisi minor untuk penyesuaian hasil',
        ];
  const reviews =
    service.reviews && service.reviews.length > 0
      ? service.reviews
      : [
          {
            author: 'Pemesan Terverifikasi · Studance',
            rating: 5.0,
            text: 'Pengerjaan rapi, komunikatif, dan tepat waktu sesuai scope.',
          },
        ];

  const handleRequestClick = () => {
    if (!isAuthenticated) {
      router.push(
        '/masuk?notice=' +
          encodeURIComponent(
            'Silakan masuk terlebih dahulu untuk mengirim Permintaan (Request Scope).'
          )
      );
      return;
    }
    setShowRequestForm(true);
  };

  const handleAskProvider = () => {
    if (!isAuthenticated) {
      router.push(
        '/masuk?notice=' +
          encodeURIComponent(
            'Silakan masuk terlebih dahulu untuk mengirim pesan ke penyedia jasa.'
          )
      );
      return;
    }
    setContactOpen(true);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const generatedId = 'ORD-2026-' + Math.floor(900 + Math.random() * 99);
    setOrderSuccessId(generatedId);
    setShowRequestForm(false);
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20">
      <Link
        href="/cari-jasa"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#52525B] hover:text-[#141416] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Cari Jasa
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Title, Thumbnail, Deliverables, Seller & Reviews */}
        <div className="lg:col-span-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[11.5px] font-semibold">
                {service.category}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11.5px] font-semibold">
                Verified .ac.id
              </span>
            </div>
            <h1 className="font-editorial text-[36px] sm:text-[46px] leading-tight text-[#141416]">
              {service.title}
            </h1>
          </div>

          <ServiceThumbnail
            theme={service.visualTheme || 'emerald'}
            category={service.category}
            tall
          />

          <div className="neu-surface rounded-[26px] p-6 space-y-5">
            <div>
              <h2 className="text-[17px] font-semibold text-[#141416]">
                Deskripsi Layanan
              </h2>
              <p className="text-[14.5px] text-[#52525B] mt-2 leading-relaxed">
                {service.description}
              </p>
            </div>

            <div className="pt-4 border-t border-[#141416]/8">
              <h3 className="text-[15px] font-semibold text-[#141416] mb-3">
                Yang Kamu Dapatkan
              </h3>
              <ul className="space-y-2 text-[14px] text-[#52525B]">
                {deliverables.map((d, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0F9D6E] shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Seller & Reviews */}
          <div className="neu-surface rounded-[26px] p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#E6F7F1] text-[#0F9D6E] flex items-center justify-center font-bold">
                  {getInitials(service.studentName)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-semibold text-[15.5px] text-[#141416]">
                      {service.studentName}
                    </h3>
                    <BadgeCheck className="w-4 h-4 text-[#0F9D6E]" />
                  </div>
                  <p className="text-[13px] text-[#52525B]">
                    {service.major ? `${service.major} • ` : ''}
                    {service.campusName}
                  </p>
                </div>
              </div>
              <div className="text-[12.5px] text-[#78716C] sm:text-right">
                <p>
                  Respons:{' '}
                  <strong className="text-[#141416]">
                    {service.responseTime || '~30 mnt'}
                  </strong>
                </p>
                <p className="tabular-nums">
                  Rating{' '}
                  <strong className="text-[#141416]">
                    ★ {service.rating.toFixed(1)}
                  </strong>{' '}
                  ({service.reviewCount} selesai)
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#141416]/8 space-y-3">
              <h4 className="text-[14px] font-semibold text-[#141416]">
                Ulasan Pemesan
              </h4>
              {reviews.map((r, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-white border border-[#141416]/6"
                >
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-semibold text-[#141416]">
                      {r.author}
                    </span>
                    <span className="text-[#D97706] font-semibold tabular-nums">
                      ★ {r.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-[13.5px] text-[#52525B]">
                    &ldquo;{r.text}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Sidebar: Request Scope Checkout */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="neu-card rounded-[28px] p-6 space-y-5">
            <div className="neu-inset p-1 rounded-2xl grid grid-cols-2 gap-1">
              {(['Basic', 'Plus'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(t)}
                  className={`py-2 rounded-xl text-[13px] font-semibold transition-all ${
                    tier === t
                      ? 'bg-white text-[#141416] shadow-sm'
                      : 'text-[#52525B]'
                  }`}
                >
                  {t === 'Plus' ? 'Plus (Prioritas)' : 'Basic'}
                </button>
              ))}
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-[12.5px] text-[#78716C]">
                Paket {tier}
              </span>
              <span className="text-[24px] font-bold tabular-nums text-[#141416]">
                {formatIDR(activePrice)}
              </span>
            </div>

            <div className="flex justify-between text-[13px] text-[#52525B] py-3 border-y border-[#141416]/8">
              <span>
                Estimasi:{' '}
                <strong className="text-[#141416]">{durationLabel}</strong>
              </span>
              <span>
                Cakupan:{' '}
                <strong className="text-[#141416]">{scopeLabel}</strong>
              </span>
            </div>

            {orderSuccessId ? (
              <div
                role="status"
                className="p-4 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 space-y-3"
              >
                <p className="text-[13.5px] font-semibold text-[#0F9D6E]">
                  ✓ Request Scope #{orderSuccessId} Terkirim!
                </p>
                <p className="text-[12.5px] text-[#52525B]">
                  Brief paket {tier} ({formatIDR(activePrice)}) sedang menunggu
                  persetujuan penyedia sebelum Escrow dikunci.
                </p>
                <Link
                  href="/pesanan"
                  className="block w-full py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold text-center"
                >
                  Buka Halaman Pesanan →
                </Link>
              </div>
            ) : !showRequestForm ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleRequestClick}
                  className="w-full py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold hover:bg-[#27272A] transition-colors"
                >
                  Kirim Permintaan (Request Scope)
                </button>
                <button
                  type="button"
                  onClick={handleAskProvider}
                  className="w-full py-3 rounded-full neu-surface text-[13.5px] font-semibold text-[#141416] hover:bg-white transition-colors"
                >
                  Tanya Penyedia
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-3">
                <div>
                  <label
                    htmlFor="brief-scope"
                    className="text-[12px] font-semibold text-[#141416] block mb-1"
                  >
                    Brief Kebutuhan (Request Scope)
                  </label>
                  <textarea
                    id="brief-scope"
                    required
                    rows={3}
                    value={brief}
                    onChange={(e) => setBrief(e.target.value)}
                    placeholder="Jelaskan detail tugas, kriteria, atau hasil yang diharapkan..."
                    className="w-full neu-inset rounded-2xl p-3 text-[13px] text-[#141416] outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="deadline-scope"
                    className="text-[12px] font-semibold text-[#141416] block mb-1"
                  >
                    Tenggat Waktu Diinginkan
                  </label>
                  <input
                    id="deadline-scope"
                    type="text"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full neu-inset rounded-xl px-3 py-2 text-[13px] text-[#141416] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A]"
                >
                  Kirim Request Scope ({formatIDR(activePrice)})
                </button>
                <button
                  type="button"
                  onClick={() => setShowRequestForm(false)}
                  className="w-full py-2 text-[12.5px] text-[#78716C] hover:text-[#141416]"
                >
                  Batal
                </button>
              </form>
            )}

            <div className="p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/15 flex items-start gap-2.5 text-[12px] text-[#52525B]">
              <ShieldCheck className="w-4 h-4 text-[#0F9D6E] shrink-0 mt-0.5" />
              <span>
                <strong>Escrow Protection:</strong> Dana hanya dikunci setelah
                scope disetujui bersama dan baru cair saat hasil di-ACC.
              </span>
            </div>
          </div>
        </aside>
      </div>

      <ServiceContactModal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
        serviceTitle={service.title}
        studentName={service.studentName}
      />
    </div>
  );
}

export default ServiceDetailClient;
