'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, AlertCircle, CheckCircle2, Store, Edit3 } from 'lucide-react';
import { toggleAvailabilityAction } from '@/app/etalase-saya/actions';

export interface MyServiceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  status: 'ACTIVE' | 'PAUSED' | 'TAKEDOWN';
  packages: Array<{
    id: string;
    tier: 'BASIC' | 'STANDARD' | 'PREMIUM';
    name: string;
    description: string;
    priceIdr: number;
    deliveryDays: number;
    maxRevisions: number;
  }>;
}

export interface EtalaseSayaClientProps {
  initialAvailable: boolean;
  initialServices: MyServiceItem[];
}

const CATEGORIES = [
  'Web Development',
  'UI/UX Design',
  'Mobile Apps',
  'Data & AI',
  'Graphic Design',
  'Writing & Translation',
  'Video & Audio',
];

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function EtalaseSayaClient({
  initialAvailable,
  initialServices,
}: EtalaseSayaClientProps) {
  const router = useRouter();
  const [services, setServices] = useState(initialServices);
  const [isAvailable, setIsAvailable] = useState(initialAvailable);
  const [isToggling, startToggleTransition] = useTransition();

  // Form Create/Edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [basicName, setBasicName] = useState('Paket Dasar');
  const [basicDesc, setBasicDesc] = useState('Hasil utama sesuai ruang lingkup yang disepakati.');
  const [basicPrice, setBasicPrice] = useState('150000');
  const [basicDays, setBasicDays] = useState('3');
  const [basicRevisions, setBasicRevisions] = useState('2');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory(CATEGORIES[0]);
    setDescription('');
    setBasicName('Paket Dasar');
    setBasicDesc('Hasil utama sesuai ruang lingkup yang disepakati.');
    setBasicPrice('150000');
    setBasicDays('3');
    setBasicRevisions('2');
  };

  const handleToggleAvailability = () => {
    const next = !isAvailable;
    setError('');
    startToggleTransition(async () => {
      try {
        const res = await toggleAvailabilityAction(next);
        setIsAvailable(res.isAvailable);
      } catch {
        setError('Gagal memperbarui status ketersediaan akademik.');
      }
    });
  };

  const startEdit = (svc: MyServiceItem) => {
    const pkg = svc.packages[0];
    setEditingId(svc.id);
    setTitle(svc.title);
    setCategory(svc.category);
    setDescription(svc.description);
    if (pkg) {
      setBasicName(pkg.name);
      setBasicDesc(pkg.description);
      setBasicPrice(String(pkg.priceIdr));
      setBasicDays(String(pkg.deliveryDays));
      setBasicRevisions(String(pkg.maxRevisions));
    }
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    const payload = {
      title: title.trim(),
      category,
      description: description.trim(),
      packages: [
        {
          tier: 'BASIC' as const,
          name: basicName.trim(),
          description: basicDesc.trim(),
          priceIdr: Number(basicPrice),
          deliveryDays: Number(basicDays),
          maxRevisions: Number(basicRevisions),
        },
      ],
    };

    try {
      const url = editingId ? `/api/v1/jasa/${editingId}` : '/api/v1/jasa';
      const method = editingId ? 'PATCH' : 'POST';
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => null)) as MyServiceItem & {
        detail?: string;
      };

      if (!response.ok) {
        setError(data?.detail || 'Gagal menyimpan layanan jasa.');
        return;
      }

      if (editingId) {
        setServices((prev) => prev.map((s) => (s.id === editingId ? data : s)));
        setSuccess('Layanan jasa berhasil diperbarui.');
      } else {
        setServices((prev) => [data, ...prev]);
        setSuccess('Layanan jasa baru berhasil dipublikasikan.');
      }

      resetForm();
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (serviceId: string) => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/api/v1/jasa/${serviceId}`, {
        method: 'DELETE',
      });
      if (!response.ok && response.status !== 204) {
        const data = (await response.json().catch(() => null)) as { detail?: string } | null;
        setError(data?.detail || 'Gagal menghapus layanan jasa.');
        return;
      }
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
      setSuccess('Layanan jasa berhasil dihapus.');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
            Mahasiswa Aktif Terverifikasi
          </span>
          <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416]">
            Etalase Jasa Saya
          </h1>
        </div>

        <div className="neu-surface rounded-full px-5 py-3 flex items-center gap-3 self-start sm:self-auto">
          <span className="text-[13px] font-semibold text-[#141416]">
            Status: {isAvailable ? 'Aktif' : 'Sibuk'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isAvailable}
            aria-label="Ubah status akademik Aktif atau Sibuk"
            disabled={isToggling}
            onClick={handleToggleAvailability}
            className={`w-12 h-6 rounded-full p-0.5 transition-colors disabled:opacity-50 ${
              isAvailable ? 'bg-[#0F9D6E]' : 'bg-[#E05A47]'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                isAvailable ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[13px] font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-[#E6F7F1] text-[#0F9D6E] text-[13px] font-medium flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Create / Edit */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="neu-surface rounded-[28px] p-6 space-y-4 h-fit"
        >
          <h2 className="text-[17px] font-bold text-[#141416] flex items-center gap-2">
            <Plus className="w-4 h-4" />
            {editingId ? 'Edit Layanan Jasa' : 'Tambah Layanan Baru'}
          </h2>

          <div>
            <label htmlFor="svc-title" className="text-[12px] font-semibold text-[#141416] block mb-1">
              Judul Layanan
            </label>
            <input
              id="svc-title"
              type="text"
              required
              minLength={5}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misal: Desain Poster & Feed Instagram"
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] outline-none"
            />
          </div>

          <div>
            <label htmlFor="svc-cat" className="text-[12px] font-semibold text-[#141416] block mb-1">
              Kategori
            </label>
            <select
              id="svc-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="svc-desc" className="text-[12px] font-semibold text-[#141416] block mb-1">
              Deskripsi (min. 20 karakter)
            </label>
            <textarea
              id="svc-desc"
              rows={3}
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] outline-none"
            />
          </div>

          <div className="pt-2 border-t border-[#141416]/8 space-y-3">
            <p className="text-[12px] font-bold text-[#141416]">Paket BASIC (IDR)</p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="pkg-price" className="text-[11px] font-semibold text-[#52525B] block mb-1">
                  Harga (IDR)
                </label>
                <input
                  id="pkg-price"
                  type="number"
                  required
                  min={10000}
                  value={basicPrice}
                  onChange={(e) => setBasicPrice(e.target.value)}
                  className="w-full neu-inset rounded-xl px-3 py-2 text-[13px] tabular-nums outline-none"
                />
              </div>
              <div>
                <label htmlFor="pkg-days" className="text-[11px] font-semibold text-[#52525B] block mb-1">
                  Durasi (Hari)
                </label>
                <input
                  id="pkg-days"
                  type="number"
                  required
                  min={1}
                  max={180}
                  value={basicDays}
                  onChange={(e) => setBasicDays(e.target.value)}
                  className="w-full neu-inset rounded-xl px-3 py-2 text-[13px] tabular-nums outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="pkg-name" className="text-[11px] font-semibold text-[#52525B] block mb-1">
                  Nama Paket
                </label>
                <input
                  id="pkg-name"
                  type="text"
                  required
                  minLength={2}
                  value={basicName}
                  onChange={(e) => setBasicName(e.target.value)}
                  className="w-full neu-inset rounded-xl px-3 py-2 text-[13px] outline-none"
                />
              </div>
              <div>
                <label htmlFor="pkg-rev" className="text-[11px] font-semibold text-[#52525B] block mb-1">
                  Maks. Revisi
                </label>
                <input
                  id="pkg-rev"
                  type="number"
                  required
                  min={0}
                  max={20}
                  value={basicRevisions}
                  onChange={(e) => setBasicRevisions(e.target.value)}
                  className="w-full neu-inset rounded-xl px-3 py-2 text-[13px] tabular-nums outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13.5px] font-semibold disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Publikasikan'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-3 rounded-full bg-[#EFECE6] text-[#141416] text-[13px] font-semibold"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        {/* Daftar Layanan */}
        <div className="lg:col-span-2 space-y-4">
          {services.length === 0 ? (
            <div className="neu-surface rounded-[28px] p-10 text-center space-y-2">
              <Store className="w-8 h-8 text-[#78716C] mx-auto" />
              <p className="font-semibold text-[#141416]">Belum ada layanan di etalase kamu.</p>
              <p className="text-[13px] text-[#52525B]">
                Gunakan formulir di sebelah kiri untuk memublikasikan paket jasa pertamamu.
              </p>
            </div>
          ) : (
            services.map((svc) => (
              <div
                key={svc.id}
                className="neu-surface rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[11px] font-semibold text-[#141416]">
                      {svc.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[11px] font-semibold text-[#0F9D6E]">
                      {svc.status}
                    </span>
                  </div>
                  <Link
                    href={`/cari-jasa/${svc.id}`}
                    className="font-bold text-[16px] text-[#141416] hover:underline block truncate"
                  >
                    {svc.title}
                  </Link>
                  <p className="text-[13px] text-[#52525B] tabular-nums">
                    {svc.packages.length} paket · Mulai dari{' '}
                    <strong className="text-[#141416]">
                      {formatIdr(svc.packages[0]?.priceIdr ?? 0)}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(svc)}
                    className="px-3.5 py-2 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(svc.id)}
                    className="px-3.5 py-2 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[12.5px] font-semibold text-[#E05A47] inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default EtalaseSayaClient;
