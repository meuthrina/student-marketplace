'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';
import { mockServices } from '@/lib/mockData';
import { ServiceCard } from '@/components/features/services/ServiceCard';
import type { ServiceOffering } from '@/types';

interface ManagedService extends ServiceOffering {
  active: boolean;
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

/**
 * EtalaseSayaPage (/etalase-saya) — Kelola Listing Jasa + Embedded Live Service Studio + Live Card Preview + Toggle Aktif/Sibuk
 */
export default function EtalaseSayaPage() {
  const {
    isAuthenticated,
    isVerifiedStudent,
    sessionUser,
    academicStatus,
    toggleAcademicStatus,
  } = useRole();

  const [services, setServices] = useState<ManagedService[]>(() =>
    mockServices.slice(0, 3).map((s) => ({ ...s, active: true }))
  );
  const [studioOpen, setStudioOpen] = useState(false);
  const [title, setTitle] = useState(
    'Jasa Notulensi Seminar & Ringkasan Materi Kuliah'
  );
  const [category, setCategory] = useState('Akademik & Penulisan');
  const [description, setDescription] = useState(
    'Bantu catat poin penting seminar, webinar, atau rapat kepanitiaan jadi ringkasan rapi siap dibagikan.'
  );
  const [priceIdr, setPriceIdr] = useState<number>(60000);
  const [durationLabel, setDurationLabel] = useState('1–2 hari');
  const [toastMsg, setToastMsg] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <p className="font-editorial text-[34px] text-[#141416]">
          Masuk untuk mengelola Etalase Jasa
        </p>
        <Link
          href="/masuk?notice=Masuk+sebagai+Mahasiswa+Terverifikasi+untuk+mengelola+Etalase+Jasa."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Masuk Sekarang
        </Link>
      </div>
    );
  }

  if (!isVerifiedStudent) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-[34px] text-[#141416]">
          Etalase Khusus Mahasiswa Terverifikasi
        </h1>
        <p className="text-[14px] text-[#52525B]">
          Verifikasi status mahasiswamu (.ac.id / KTM) untuk membuka dan
          mengelola etalase jasa.
        </p>
        <Link
          href="/verifikasi-mahasiswa"
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          🎓 Verifikasi Mahasiswa Sekarang
        </Link>
      </div>
    );
  }

  const previewService: ServiceOffering = {
    id: 'srv-pitchdeck',
    title: title || 'Judul Jasa Mahasiswa',
    category,
    description: description || 'Deskripsi singkat layanan mahasiswa.',
    price: Number(priceIdr) || 50000,
    plusPrice: Math.round((Number(priceIdr) || 50000) * 1.6),
    durationDays: 2,
    durationLabel,
    scopeLabel: 'Terbuka Umum',
    visualTheme: 'emerald',
    studentId: sessionUser?.id || 'usr-mhs',
    studentName: sessionUser?.name || 'Mahasiswa Terverifikasi',
    studentAvatar: '',
    campusName: sessionUser?.campusName || 'Universitas Pertamina',
    major: sessionUser?.major || 'Mahasiswa Aktif',
    academicStatus,
    isVerifiedStudent: true,
    rating: 5.0,
    reviewCount: 0,
    sampleImages: [],
    createdAt: new Date().toISOString(),
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: ManagedService = {
      ...previewService,
      id: 'srv-' + Date.now(),
      active: true,
    };
    setServices((prev) => [newItem, ...prev]);
    setStudioOpen(false);
    setToastMsg('Listing jasa baru berhasil dipublikasikan ke Etalase Saya!');
  };

  const handleToggleActive = (id: string) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
  };

  const handleDelete = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    setToastMsg('Listing jasa dihapus dari etalase.');
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
            Etalase Penyedia Jasa ·{' '}
            {sessionUser?.campusName || 'Kampus Terverifikasi'}
          </span>
          <h1 className="font-editorial text-[40px] sm:text-[48px] leading-tight mt-1 text-[#141416]">
            Kelola Etalase Jasa Saya
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void toggleAcademicStatus()}
            className={`px-4 py-2.5 rounded-full text-[13px] font-semibold border transition-all ${
              academicStatus === 'aktif'
                ? 'bg-[#E6F7F1] text-[#0F9D6E] border-[#0F9D6E]/20'
                : 'bg-[#FEE2E2] text-[#E05A47] border-[#E05A47]/20'
            }`}
          >
            {academicStatus === 'aktif'
              ? '🟢 Status: Aktif'
              : '🔴 Status: Sibuk'}
          </button>

          <button
            type="button"
            onClick={() => setStudioOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A]"
          >
            <Plus className="w-4 h-4" />
            <span>
              {studioOpen ? 'Tutup Studio' : 'Buat Listing Jasa Baru'}
            </span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="mb-6 p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 text-[#0F9D6E] text-[13px] font-semibold"
        >
          {toastMsg}
        </div>
      )}

      {/* Embedded Live Service Studio + Live Card Preview */}
      {studioOpen && (
        <div className="neu-surface rounded-[28px] p-6 sm:p-8 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handlePublish} className="lg:col-span-7 space-y-4">
            <h2 className="font-editorial text-[30px] text-[#141416]">
              Live Service Studio
            </h2>

            <div>
              <label
                htmlFor="studio-title"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                Judul Jasa
              </label>
              <input
                id="studio-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[14px] text-[#141416] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="studio-cat"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Kategori
                </label>
                <select
                  id="studio-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] text-[#141416] outline-none"
                >
                  <option>Riset &amp; Kuesioner</option>
                  <option>Akademik &amp; Penulisan</option>
                  <option>Desain &amp; Kreatif</option>
                  <option>Data &amp; Analisis</option>
                  <option>Teknologi &amp; Web</option>
                  <option>Dokumentasi &amp; Event</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="studio-price"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Harga Mulai (IDR)
                </label>
                <input
                  id="studio-price"
                  type="number"
                  min={15000}
                  step={5000}
                  required
                  value={priceIdr}
                  onChange={(e) => setPriceIdr(Number(e.target.value))}
                  className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] text-[#141416] tabular-nums outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-duration"
                  className="text-[12px] font-semibold text-[#141416] block mb-1"
                >
                  Estimasi Durasi
                </label>
                <input
                  id="studio-duration"
                  type="text"
                  required
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-[13.5px] text-[#141416] outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="studio-desc"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                Deskripsi Singkat
              </label>
              <textarea
                id="studio-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full neu-inset rounded-2xl p-3.5 text-[13.5px] text-[#141416] outline-none"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A]"
            >
              Publikasikan ke Etalase &amp; Cari Jasa
            </button>
          </form>

          <div className="lg:col-span-5">
            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#0F9D6E] block mb-2">
              Live Preview Kartu
            </span>
            <ServiceCard service={previewService} />
          </div>
        </div>
      )}

      {/* Daftar Listing Jasa Milik Mahasiswa */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {services.map((s) => {
          const isEffectiveActive = s.active && academicStatus === 'aktif';
          return (
            <div
              key={s.id}
              className="neu-card rounded-[26px] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#141416]">
                    {s.category}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      isEffectiveActive
                        ? 'bg-[#E6F7F1] text-[#0F9D6E]'
                        : 'bg-[#FEE2E2] text-[#E05A47]'
                    }`}
                  >
                    {isEffectiveActive ? 'Tayang' : 'Dijeda'}
                  </span>
                </div>
                <h3 className="text-[16px] font-semibold text-[#141416]">
                  {s.title}
                </h3>
                <p className="text-[15px] font-bold tabular-nums mt-2 text-[#141416]">
                  {formatIDR(s.price)}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-[#141416]/8">
                <button
                  type="button"
                  onClick={() => handleToggleActive(s.id)}
                  className="flex-1 py-2 rounded-xl bg-[#EFECE6] hover:bg-[#E6E1D6] text-[12.5px] font-semibold text-[#141416] flex items-center justify-center gap-1.5 transition-colors"
                >
                  {s.active ? (
                    <PauseCircle className="w-4 h-4" />
                  ) : (
                    <PlayCircle className="w-4 h-4" />
                  )}
                  <span>{s.active ? 'Jeda' : 'Aktifkan'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  className="p-2 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#E05A47] transition-colors"
                  aria-label={`Hapus listing ${s.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
