/**
 * File components/features/client/CreateProjectForm.tsx menyediakan antarmuka formulir
 * pembuatan proyek baru oleh klien yang terhubung ke POST /api/v1/proyek.
 * Acuan: docs/kebutuhan.md dan docs/arsitektur.md
 */

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Globe, Building2 } from 'lucide-react';

const CATEGORIES = [
  'Web Development',
  'UI/UX Design',
  'Mobile Apps',
  'Data & AI',
  'Graphic Design',
  'Writing & Translation',
  'Video & Audio',
];

/**
 * CreateProjectForm — Terhubung ke `POST /api/v1/proyek` dengan error per field (RFC 9457).
 */
export function CreateProjectForm() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [budgetIdr, setBudgetIdr] = useState('1000000');
  // Hitung tanggal tenggat default (+14 hari) secara lazy saat inisialisasi state agar render tetap murni
  const [deadlineDate, setDeadlineDate] = useState(() =>
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [visibility, setVisibility] = useState<'PUBLIC' | 'CAMPUS_ONLY'>('PUBLIC');
  const [targetCampusDomain, setTargetCampusDomain] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});
    setSuccess('');

    setIsSubmitting(true);
    try {
      const deadlineAt = new Date(`${deadlineDate}T23:59:59.000Z`).toISOString();
      const response = await fetch('/api/v1/proyek', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          description: description.trim(),
          budgetIdr: Number(budgetIdr),
          deadlineAt,
          visibility,
          targetCampusDomain:
            visibility === 'CAMPUS_ONLY'
              ? targetCampusDomain.trim().toLowerCase()
              : null,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        id?: string;
        detail?: string;
        errors?: Record<string, string[] | undefined>;
      } | null;

      if (!response.ok) {
        if (data?.errors) {
          setFieldErrors(data.errors);
        }
        setFormError(data?.detail || 'Gagal memublikasikan proyek. Periksa kembali masukan.');
        return;
      }

      setSuccess('Proyek berhasil dipublikasikan dan deposit ditahan! Mengalihkan...');
      router.push(data?.id ? `/cari-proyek/${data.id}` : '/proyek-saya');
      router.refresh();
    } catch {
      setFormError('Tidak dapat menghubungi server. Coba beberapa saat lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-5"
    >
      {formError && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[13px] font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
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

      <div>
        <label htmlFor="proj-title" className="text-[12px] font-semibold text-[#141416] block mb-1">
          Judul Proyek
        </label>
        <input
          id="proj-title"
          type="text"
          required
          minLength={5}
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={fieldErrors.title ? 'err-proj-title' : undefined}
          placeholder="Contoh: Redesign Website Profil UMKM Kopi"
          className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] outline-none"
        />
        {fieldErrors.title?.[0] && (
          <p id="err-proj-title" className="text-[12px] text-[#E05A47] mt-1">
            {fieldErrors.title[0]}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="proj-category" className="text-[12px] font-semibold text-[#141416] block mb-1">
            Kategori
          </label>
          <select
            id="proj-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="proj-budget" className="text-[12px] font-semibold text-[#141416] block mb-1">
            Anggaran Proyek (IDR)
          </label>
          <input
            id="proj-budget"
            type="number"
            required
            min={25000}
            step={1000}
            value={budgetIdr}
            onChange={(e) => setBudgetIdr(e.target.value)}
            aria-invalid={Boolean(fieldErrors.budgetIdr)}
            aria-describedby={fieldErrors.budgetIdr ? 'err-proj-budget' : undefined}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] tabular-nums outline-none"
          />
          {fieldErrors.budgetIdr?.[0] && (
            <p id="err-proj-budget" className="text-[12px] text-[#E05A47] mt-1">
              {fieldErrors.budgetIdr[0]}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="proj-deadline" className="text-[12px] font-semibold text-[#141416] block mb-1">
          Tenggat Waktu
        </label>
        <input
          id="proj-deadline"
          type="date"
          required
          value={deadlineDate}
          onChange={(e) => setDeadlineDate(e.target.value)}
          aria-invalid={Boolean(fieldErrors.deadlineAt)}
          aria-describedby={fieldErrors.deadlineAt ? 'err-proj-deadline' : undefined}
          className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] outline-none"
        />
        {fieldErrors.deadlineAt?.[0] && (
          <p id="err-proj-deadline" className="text-[12px] text-[#E05A47] mt-1">
            {fieldErrors.deadlineAt[0]}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <span className="text-[12px] font-semibold text-[#141416] block">
          Jangkauan Visibilitas
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setVisibility('PUBLIC')}
            className={`p-3.5 rounded-2xl border text-left transition-colors ${
              visibility === 'PUBLIC'
                ? 'bg-[#E6F7F1] border-[#0F9D6E] text-[#141416]'
                : 'bg-[#F7F6F2] border-[#141416]/10 text-[#52525B]'
            }`}
          >
            <p className="font-semibold text-[13.5px] inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#0F9D6E]" /> Terbuka Umum
            </p>
            <p className="text-[11.5px] mt-0.5">
              Semua mahasiswa terverifikasi nasional dapat melamar.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setVisibility('CAMPUS_ONLY')}
            className={`p-3.5 rounded-2xl border text-left transition-colors ${
              visibility === 'CAMPUS_ONLY'
                ? 'bg-[#DBEAFE] border-[#2563EB] text-[#141416]'
                : 'bg-[#F7F6F2] border-[#141416]/10 text-[#52525B]'
            }`}
          >
            <p className="font-semibold text-[13.5px] inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#2563EB]" /> Internal Kampus
            </p>
            <p className="text-[11.5px] mt-0.5">
              Hanya mahasiswa dari domain kampus tertentu.
            </p>
          </button>
        </div>

        {visibility === 'CAMPUS_ONLY' && (
          <div className="pt-2">
            <label
              htmlFor="proj-campus-domain"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              Domain Kampus Target (.ac.id)
            </label>
            <input
              id="proj-campus-domain"
              type="text"
              required
              value={targetCampusDomain}
              onChange={(e) => setTargetCampusDomain(e.target.value)}
              placeholder="universitaspertamina.ac.id"
              aria-invalid={Boolean(fieldErrors.targetCampusDomain)}
              aria-describedby={
                fieldErrors.targetCampusDomain ? 'err-proj-domain' : undefined
              }
              className="w-full neu-inset rounded-2xl px-4 py-3 text-[13.5px] outline-none"
            />
            {fieldErrors.targetCampusDomain?.[0] && (
              <p id="err-proj-domain" className="text-[12px] text-[#E05A47] mt-1">
                {fieldErrors.targetCampusDomain[0]}
              </p>
            )}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="proj-desc" className="text-[12px] font-semibold text-[#141416] block mb-1">
          Deskripsi Kebutuhan (min. 20 karakter)
        </label>
        <textarea
          id="proj-desc"
          rows={5}
          required
          minLength={20}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? 'err-proj-desc' : undefined}
          placeholder="Jelaskan tujuan proyek, deliverables yang diharapkan, dan kriteria penerimaan..."
          className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] outline-none"
        />
        {fieldErrors.description?.[0] && (
          <p id="err-proj-desc" className="text-[12px] text-[#E05A47] mt-1">
            {fieldErrors.description[0]}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[14px] font-semibold transition-colors disabled:opacity-50"
      >
        {isSubmitting ? 'Memproses & Menahan Deposit...' : 'Publikasikan Proyek & Tahan Deposit'}
      </button>
    </form>
  );
}

export default CreateProjectForm;
