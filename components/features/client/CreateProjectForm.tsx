'use client';

import React, { useActionState, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';
import { simpanProyek } from '@/app/client/projects/actions';

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

function getDefaultFutureDate(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

/**
 * CreateProjectForm — Formulir Posting Proyek Baru (Editorial Soft-Neumorphism)
 *
 * Tetap terhubung penuh ke Server Action `simpanProyek` (`app/client/projects/actions.ts`),
 * skema validasi Zod `skemaProyek` (`lib/skema.ts` — kategori `KATEGORI_PROYEK`, anggaran >= 50.000,
 * `isCampusOnly` stringbool, `campusName`, & `tenggatWaktu` di masa depan), serta persistensi Prisma.
 */
export function CreateProjectForm() {
  const { isAuthenticated, sessionUser } = useRole();
  const [status, formAction, isPending] = useActionState(simpanProyek, {});
  const [budget, setBudget] = useState<number>(
    Number(status.nilai?.anggaran) || 500000
  );
  const [visType, setVisType] = useState<'umum' | 'internal'>(
    status.nilai?.isCampusOnly === 'true' ? 'internal' : 'umum'
  );
  const [campusName, setCampusName] = useState<string>(
    status.nilai?.campusName ||
      sessionUser?.campusName ||
      'Universitas Pertamina'
  );

  if (!isAuthenticated) {
    return (
      <div className="neu-surface rounded-[28px] p-10 text-center space-y-4">
        <p className="font-editorial text-[32px] text-[#141416]">
          Silakan masuk terlebih dahulu
        </p>
        <p className="text-[14px] text-[#52525B]">
          Setiap akun Studance yang sudah masuk dapat memposting kebutuhan
          proyek ke Bursa Proyek.
        </p>
        <Link
          href="/masuk?notice=Silakan+masuk+terlebih+dahulu+untuk+memposting+proyek+baru."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Ke Halaman Masuk
        </Link>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-5"
    >
      {/* Hidden fields mapped strictly to skemaProyek */}
      <input
        type="hidden"
        name="isCampusOnly"
        value={visType === 'internal' ? 'true' : 'false'}
      />

      {status.pesan && (
        <div
          role="status"
          aria-live="polite"
          className={`p-4 rounded-2xl text-[13px] font-semibold flex items-start gap-2.5 ${
            status.success
              ? 'bg-[#E6F7F1] border border-[#0F9D6E]/25 text-[#0F9D6E]'
              : 'bg-[#FEE2E2] border border-[#E05A47]/20 text-[#E05A47]'
          }`}
        >
          {status.success ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <span>{status.pesan}</span>
            {status.success && (
              <div>
                <Link
                  href="/cari-proyek"
                  className="underline font-bold text-[#141416]"
                >
                  Lihat di Bursa Proyek →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Judul Proyek */}
      <div>
        <label
          htmlFor="judul"
          className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
        >
          Judul Proyek
        </label>
        <input
          id="judul"
          name="judul"
          type="text"
          required
          defaultValue={status.nilai?.judul}
          aria-invalid={Boolean(status.galat?.judul)}
          placeholder="Contoh: Desain Maskot & Merchandise Dies Natalis Fakultas"
          className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none"
        />
        {status.galat?.judul?.[0] && (
          <p role="alert" className="text-[12px] text-[#E05A47] mt-1">
            {status.galat.judul[0]}
          </p>
        )}
      </div>

      {/* Kategori & Anggaran */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="kategori"
            className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
          >
            Kategori
          </label>
          <select
            id="kategori"
            name="kategori"
            required
            defaultValue={status.nilai?.kategori || 'Academic & Tutoring'}
            aria-invalid={Boolean(status.galat?.kategori)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] outline-none"
          >
            <option value="Academic & Tutoring">
              Riset, Akademik &amp; Kuesioner
            </option>
            <option value="Writing & Translation">
              Penulisan, Transkrip &amp; Proofreading
            </option>
            <option value="Graphic Design">Desain &amp; Kreatif Visual</option>
            <option value="UI/UX Design">UI/UX &amp; Presentasi</option>
            <option value="Data & AI">Data, Statistik &amp; Analisis</option>
            <option value="Web Development">Teknologi &amp; Web</option>
            <option value="Mobile Apps">Aplikasi Mobile</option>
            <option value="Video & Audio">Dokumentasi, Foto &amp; Video</option>
          </select>
          {status.galat?.kategori?.[0] && (
            <p role="alert" className="text-[12px] text-[#E05A47] mt-1">
              {status.galat.kategori[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="anggaran"
            className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
          >
            Anggaran / Budget (IDR)
          </label>
          <input
            id="anggaran"
            name="anggaran"
            type="number"
            min={50000}
            max={50000000}
            step={25000}
            required
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            aria-invalid={Boolean(status.galat?.anggaran)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] tabular-nums outline-none"
          />
          {status.galat?.anggaran?.[0] && (
            <p role="alert" className="text-[12px] text-[#E05A47] mt-1">
              {status.galat.anggaran[0]}
            </p>
          )}
        </div>
      </div>

      {/* Deskripsi & Deliverables */}
      <div>
        <label
          htmlFor="deskripsi"
          className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
        >
          Detail &amp; Deliverables (Min. 20 karakter)
        </label>
        <textarea
          id="deskripsi"
          name="deskripsi"
          rows={4}
          required
          defaultValue={status.nilai?.deskripsi}
          aria-invalid={Boolean(status.galat?.deskripsi)}
          placeholder="Ceritakan konteks proyek, output yang diharapkan, dan kriteria mahasiswa..."
          className="w-full neu-inset rounded-2xl p-4 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none"
        />
        {status.galat?.deskripsi?.[0] && (
          <p role="alert" className="text-[12px] text-[#E05A47] mt-1">
            {status.galat.deskripsi[0]}
          </p>
        )}
      </div>

      {/* Tenggat Waktu & Visibilitas Proyek */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="tenggatWaktu"
            className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
          >
            Tenggat Waktu
          </label>
          <input
            id="tenggatWaktu"
            name="tenggatWaktu"
            type="date"
            required
            defaultValue={
              status.nilai?.tenggatWaktu || getDefaultFutureDate()
            }
            aria-invalid={Boolean(status.galat?.tenggatWaktu)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] outline-none"
          />
          {status.galat?.tenggatWaktu?.[0] && (
            <p role="alert" className="text-[12px] text-[#E05A47] mt-1">
              {status.galat.tenggatWaktu[0]}
            </p>
          )}
        </div>

        <div>
          <span className="text-[12.5px] font-semibold text-[#141416] block mb-1.5">
            Visibilitas Proyek
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setVisType('umum')}
              className={`py-3 px-3 rounded-xl text-[12.5px] font-semibold border transition-all ${
                visType === 'umum'
                  ? 'bg-[#141416] text-[#F7F6F2] border-[#141416]'
                  : 'bg-[#EFECE6] text-[#52525B] border-transparent'
              }`}
            >
              Terbuka Umum
            </button>
            <button
              type="button"
              onClick={() => setVisType('internal')}
              className={`py-3 px-3 rounded-xl text-[12.5px] font-semibold border transition-all ${
                visType === 'internal'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#EFECE6] text-[#52525B] border-transparent'
              }`}
            >
              Internal Kampus
            </button>
          </div>
        </div>
      </div>

      {visType === 'internal' && (
        <div>
          <label
            htmlFor="campusName"
            className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
          >
            Nama Kampus Target
          </label>
          <input
            id="campusName"
            name="campusName"
            type="text"
            required
            value={campusName}
            onChange={(e) => setCampusName(e.target.value)}
            aria-invalid={Boolean(status.galat?.campusName)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] outline-none"
          />
          {status.galat?.campusName?.[0] && (
            <p role="alert" className="text-[12px] text-[#E05A47] mt-1">
              {status.galat.campusName[0]}
            </p>
          )}
        </div>
      )}

      {/* Tags Keahlian Opsional */}
      <div>
        <label
          htmlFor="keahlian"
          className="text-[12.5px] font-semibold text-[#141416] block mb-1.5"
        >
          Tag Keahlian Terkait (Opsional, pisahkan dengan koma)
        </label>
        <input
          id="keahlian"
          name="keahlian"
          type="text"
          defaultValue={status.nilai?.keahlian}
          placeholder="Contoh: Survei, SPSS, Desain Grafis, Next.js"
          className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] placeholder:text-[#78716C] outline-none"
        />
      </div>

      {/* Info Deposit Escrow */}
      <div className="p-4 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/20 flex items-start gap-3 text-[13px] text-[#52525B]">
        <ShieldCheck className="w-5 h-5 text-[#0F9D6E] shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-[#141416]">Info Deposit Escrow</p>
          <p className="mt-0.5">
            Posting proyek gratis. Deposit Escrow sebesar{' '}
            <strong className="text-[#141416] tabular-nums">
              {formatIDR(budget)}
            </strong>{' '}
            baru dibayarkan setelah kamu memilih satu mahasiswa pemenang
            proposal.
          </p>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[14px] font-semibold hover:bg-[#27272A] transition-colors disabled:opacity-50"
      >
        {isPending ? 'Mempublikasikan Proyek...' : 'Publikasikan Proyek Sekarang'}
      </button>
    </form>
  );
}

export default CreateProjectForm;
