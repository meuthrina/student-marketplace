'use client';

import React, { useActionState, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { Project, User, Bid } from '@/types';
import { ScopeBadge } from '@/components/ui/ScopeBadge';
import { useRole } from '@/contexts/RoleContext';
import { kirimPenawaran } from '@/app/projects/[id]/actions';
import { ProjectBidsPanel } from '@/components/features/projects/ProjectBidsPanel';

export interface ProjectDetailClientProps {
  project: Project;
  currentUser?: User;
  initialBids?: Bid[];
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

/**
 * ProjectDetailClient — Detail Proyek & Sealed Proposal Vault (Editorial Soft-Neumorphism)
 *
 * Mengintegrasikan:
 * - Server Action `kirimPenawaran` (`app/projects/[id]/actions.ts`)
 * - Validasi Zod `skemaPenawaran` (`lib/skema.ts`)
 * - Penyegelan Kriptografis `sealProposal` (AES-256-GCM + HKDF + SHA-256 receipt hash)
 * - Transaksi Atomik Prisma (`Bid.create` + `Project.bidsCount` increment)
 * - CRUD Proposal Masuk (`ProjectBidsPanel` -> `ubahPenawaran` & `batalkanPenawaran`)
 */
export function ProjectDetailClient({
  project,
  initialBids = [],
}: ProjectDetailClientProps) {
  const { isAuthenticated, isVerifiedStudent } = useRole();
  const [state, formAction, isPending] = useActionState(kirimPenawaran, {});
  const [teksProposal, setTeksProposal] = useState(
    state.nilai?.pesanProposal || ''
  );

  const formattedDeadline = project.deadline
    ? new Date(project.deadline).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  const formattedCreatedAt = project.createdAt
    ? new Date(project.createdAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Baru-baru ini';

  const proposalsCount = Math.max(
    project.bidsCount ?? 0,
    initialBids.length
  );

  const expectedOutputs =
    project.skillTags && project.skillTags.length > 0
      ? [
          `Deliverables utama sesuai brief proyek kategori ${project.category}`,
          `Penerapan kompetensi: ${project.skillTags.join(', ')}`,
          'Dokumentasi singkat & file hasil kerja final siap review',
        ]
      : [
          'Output terstruktur sesuai rincian kebutuhan proyek',
          'File master / laporan siap digunakan',
          'Revisi minor sesuai kesepakatan ruang lingkup',
        ];

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20">
      <Link
        href="/cari-proyek"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#52525B] hover:text-[#141416] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Cari Proyek
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Header, Detail Brief, Sealed Proposal Vault, & Bids Panel */}
        <div className="lg:col-span-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-[#141416] text-[#F7F6F2] text-[11.5px] font-semibold">
                Open Brief
              </span>
              <ScopeBadge
                scope={project.scope}
                targetCampus={project.targetCampus}
                size="sm"
              />
              <span className="px-3 py-1 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[11.5px] font-semibold">
                Deadline {formattedDeadline}
              </span>
            </div>

            <h1 className="font-editorial text-[36px] sm:text-[46px] leading-tight text-[#141416]">
              {project.title}
            </h1>
            <p className="text-[13.5px] text-[#78716C] mt-2">
              Dipasang oleh{' '}
              <strong className="text-[#141416]">{project.clientName}</strong> ·{' '}
              {formattedCreatedAt}
            </p>
          </div>

          {/* Detail Kebutuhan & Deliverables */}
          <div className="neu-surface rounded-[26px] p-6 space-y-5">
            <div>
              <h2 className="text-[17px] font-semibold text-[#141416]">
                Detail Kebutuhan
              </h2>
              <p className="text-[14.5px] text-[#52525B] mt-2 leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </div>

            {project.skillTags && project.skillTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {project.skillTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[12px] font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-[#141416]/8">
              <h3 className="text-[15px] font-semibold text-[#141416] mb-3">
                Output yang Diharapkan
              </h3>
              <ul className="space-y-2 text-[14px] text-[#52525B]">
                {expectedOutputs.map((d, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0F9D6E] shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sealed Proposal Vault (Integrated with kirimPenawaran + lib/crypto/proposal-vault.ts) */}
          <section
            aria-label="Sealed Proposal Vault"
            className="neu-card rounded-[28px] p-6 sm:p-7 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-[30px] leading-tight text-[#141416]">
                Sealed Proposal Vault
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11.5px] font-semibold">
                <Lock className="w-3.5 h-3.5" /> AES-256-GCM &amp; SHA-256
              </span>
            </div>

            {!isAuthenticated ? (
              <div className="p-5 rounded-2xl bg-[#EFECE6] text-center space-y-3">
                <p className="text-[14px] text-[#52525B]">
                  Masuk sebagai Mahasiswa Terverifikasi untuk mengajukan
                  proposal ke proyek ini.
                </p>
                <Link
                  href={
                    '/masuk?notice=' +
                    encodeURIComponent(
                      'Masuk untuk melamar proyek di Sealed Proposal Vault.'
                    )
                  }
                  className="inline-block px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold hover:bg-[#27272A]"
                >
                  Masuk Sekarang
                </Link>
              </div>
            ) : !isVerifiedStudent ? (
              <div className="p-5 rounded-2xl bg-[#FEF3C7] text-[#92400E] space-y-3">
                <p className="text-[14px] font-semibold">
                  Khusus Mahasiswa Terverifikasi (.ac.id / KTM)
                </p>
                <p className="text-[13px]">
                  Verifikasi status mahasiswamu terlebih dahulu agar bisa
                  melamar proyek di Sealed Proposal Vault dan membuka etalase
                  jasa.
                </p>
                <Link
                  href="/verifikasi-mahasiswa"
                  className="inline-block px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
                >
                  🎓 Verifikasi Mahasiswa Sekarang
                </Link>
              </div>
            ) : state.success ? (
              <div
                role="status"
                className="p-5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 space-y-2.5"
              >
                <p className="font-semibold text-[#0F9D6E] flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" /> Proposal Berhasil Disegel
                  di Vault &amp; Tersimpan di PostgreSQL
                </p>
                <p className="text-[13px] text-[#52525B]">
                  Tanda terima kriptografis paket AES-256-GCM Anda:
                </p>
                {state.vaultReceiptHash && (
                  <code className="block px-3.5 py-2.5 rounded-xl bg-[#141416] text-[#E6F7F1] text-[12px] font-mono break-all">
                    {state.vaultReceiptHash}
                  </code>
                )}
              </div>
            ) : (
              <form action={formAction} className="space-y-4">
                <input type="hidden" name="proyekId" value={project.id} />

                {state.pesan && !state.success && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{state.pesan}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="nominalPenawaran"
                      className="text-[12px] font-semibold text-[#141416] block mb-1"
                    >
                      Penawaran Harga (IDR)
                    </label>
                    <input
                      id="nominalPenawaran"
                      name="nominalPenawaran"
                      type="number"
                      required
                      min={25000}
                      max={50000000}
                      defaultValue={
                        state.nilai?.nominalPenawaran || project.budget
                      }
                      aria-invalid={Boolean(state.galat?.nominalPenawaran)}
                      className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[14px] text-[#141416] tabular-nums outline-none"
                    />
                    {state.galat?.nominalPenawaran?.[0] && (
                      <p className="text-[12px] text-[#E05A47] mt-1">
                        {state.galat.nominalPenawaran[0]}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="durasiHari"
                      className="text-[12px] font-semibold text-[#141416] block mb-1"
                    >
                      Estimasi Pengerjaan (Hari)
                    </label>
                    <input
                      id="durasiHari"
                      name="durasiHari"
                      type="number"
                      required
                      min={1}
                      max={180}
                      defaultValue={state.nilai?.durasiHari || 5}
                      aria-invalid={Boolean(state.galat?.durasiHari)}
                      className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[14px] text-[#141416] tabular-nums outline-none"
                    />
                    {state.galat?.durasiHari?.[0] && (
                      <p className="text-[12px] text-[#E05A47] mt-1">
                        {state.galat.durasiHari[0]}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="pesanProposal"
                      className="text-[12px] font-semibold text-[#141416]"
                    >
                      Catatan &amp; Pendekatan Proposal (Min. 20 karakter)
                    </label>
                    <span className="text-[11px] text-[#78716C] tabular-nums">
                      {1500 - teksProposal.length} tersisa
                    </span>
                  </div>
                  <textarea
                    id="pesanProposal"
                    name="pesanProposal"
                    rows={3}
                    required
                    maxLength={1500}
                    value={teksProposal}
                    onChange={(e) => setTeksProposal(e.target.value)}
                    aria-invalid={Boolean(state.galat?.pesanProposal)}
                    placeholder="Jelaskan pengalaman singkatmu dan bagaimana kamu akan menyelesaikan proyek ini..."
                    className="w-full neu-inset rounded-2xl p-3.5 text-[13.5px] text-[#141416] outline-none"
                  />
                  {state.galat?.pesanProposal?.[0] && (
                    <p className="text-[12px] text-[#E05A47] mt-1">
                      {state.galat.pesanProposal[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="portofolioUrl"
                    className="text-[12px] font-semibold text-[#141416] block mb-1"
                  >
                    Tautan Portofolio Pendukung (Opsional)
                  </label>
                  <input
                    id="portofolioUrl"
                    name="portofolioUrl"
                    type="url"
                    defaultValue={state.nilai?.portofolioUrl || ''}
                    placeholder="https://..."
                    className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#141416] outline-none"
                  />
                  {state.galat?.portofolioUrl?.[0] && (
                    <p className="text-[12px] text-[#E05A47] mt-1">
                      {state.galat.portofolioUrl[0]}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A] transition-colors disabled:opacity-50"
                >
                  {isPending
                    ? 'Menyegel & Mengirim...'
                    : 'Segel & Kirim Proposal →'}
                </button>
              </form>
            )}
          </section>

          {/* Daftar Proposal Masuk & CRUD Penawaran (Pekan 6 PAW) */}
          {isAuthenticated && initialBids.length > 0 && (
            <ProjectBidsPanel bids={initialBids} projectId={project.id} />
          )}
        </div>

        {/* Right Sticky Summary Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="neu-card rounded-[28px] p-6 space-y-4">
            <div>
              <span className="text-[12px] text-[#78716C] block">
                Anggaran Proyek
              </span>
              <span className="text-[26px] font-bold tabular-nums text-[#141416]">
                {formatIDR(project.budget)}
              </span>
            </div>

            <div className="space-y-2 text-[13px] text-[#52525B] py-3 border-y border-[#141416]/8">
              <div className="flex justify-between gap-2">
                <span>Tenggat</span>
                <strong className="text-[#E05A47] text-right">
                  {formattedDeadline}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Proposal Masuk</span>
                <strong className="text-[#141416] tabular-nums">
                  {proposalsCount} proposal
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Visibilitas</span>
                <strong className="text-[#141416] text-right">
                  {project.scope === 'CAMPUS_SPECIFIC'
                    ? `Internal ${project.targetCampus || 'Kampus'}`
                    : 'Terbuka Umum'}
                </strong>
              </div>
            </div>

            <p className="text-[12px] text-[#78716C] leading-relaxed">
              Seluruh proposal di Studance terlindungi{' '}
              <strong className="text-[#141416]">Sealed Proposal Vault</strong>{' '}
              (AES-256-GCM + AAD) sehingga peserta lain tidak dapat mengintip
              atau memanipulasi nominal tawaranmu.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ProjectDetailClient;
