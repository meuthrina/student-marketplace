'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Globe,
  Building2,
  ShieldCheck,
  Lock,
  Calendar,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { ProposalBidForm } from '@/components/features/projects/ProposalBidForm';

export interface ProjectProposalView {
  id: string;
  studentId: string;
  studentName: string;
  studentCampus: string | null;
  status: string;
  keyVersion: string;
  createdAt: string;
  decrypted: {
    bidAmountIdr: number;
    durationDays: number;
    strategyPitch: string;
  } | null;
}

export interface ProjectDetailClientProps {
  project: {
    id: string;
    clientId: string;
    clientName: string;
    title: string;
    category: string;
    description: string;
    budgetIdr: number;
    deadlineAt: string;
    visibility: 'PUBLIC' | 'CAMPUS_ONLY';
    targetCampusDomain: string | null;
    status: string;
    depositStatus: string;
    proposalCount: number;
  };
  proposals: ProjectProposalView[];
  currentUser: {
    userId: string;
    role: 'USER' | 'ADMIN';
    studentStatus: string;
    campusDomain: string | null;
  } | null;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProjectDetailClient({
  project,
  proposals,
  currentUser,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isOwner = currentUser !== null && currentUser.userId === project.clientId;
  const isAdmin = currentUser?.role === 'ADMIN';
  const canViewProposals = isOwner || isAdmin;
  const isVerified = currentUser?.studentStatus === 'VERIFIED';

  const handleSelectProposal = async (proposalId: string) => {
    setError('');
    setSuccess('');
    setSelectingId(proposalId);
    try {
      const response = await fetch('/api/v1/pesanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: 'PROJECT',
          projectId: project.id,
          proposalId,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        detail?: string;
      } | null;

      if (!response.ok) {
        setError(data?.detail || 'Gagal memilih proposal dan membuat pesanan.');
        return;
      }

      setSuccess('Proposal dipilih dan pesanan dibuat! Mengalihkan ke /pesanan...');
      router.push('/pesanan');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server pemesanan.');
    } finally {
      setSelectingId(null);
    }
  };

  const deadlineText = new Date(project.deadlineAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <Link
        href="/cari-proyek"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#52525B] hover:text-[#141416]"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Papan Proyek
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[12px] font-semibold">
                {project.category}
              </span>
              {project.visibility === 'CAMPUS_ONLY' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[12px] font-semibold">
                  <Building2 className="w-3.5 h-3.5" />
                  Khusus Kampus: {project.targetCampusDomain}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-semibold">
                  <Globe className="w-3.5 h-3.5" /> Terbuka Umum
                </span>
              )}
              <span className="px-3 py-1 rounded-full bg-[#F7F6F2] text-[#52525B] text-[12px] font-semibold">
                Status: {project.status}
              </span>
            </div>

            <h1 className="font-editorial text-[34px] sm:text-[42px] leading-tight text-[#141416]">
              {project.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#52525B] pb-3 border-b border-[#141416]/8">
              <span>
                Klien: <strong className="text-[#141416]">{project.clientName}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" /> Tenggat: {deadlineText}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#0F9D6E] font-semibold">
                <ShieldCheck className="w-4 h-4" /> Deposit: {project.depositStatus}
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-[15px] font-semibold text-[#141416]">Deskripsi Kebutuhan</h2>
              <p className="text-[14px] text-[#52525B] leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </div>
          </div>

          {/* Daftar Proposal Terdekripsi (Hanya Pemilik Proyek / Admin) */}
          {canViewProposals && (
            <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold text-[#141416] inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#2563EB]" />
                  Proposal Masuk ({proposals.length})
                </h2>
                <span className="text-[11.5px] font-semibold text-[#2563EB] bg-[#DBEAFE] px-2.5 py-1 rounded-full">
                  Didekripsi khusus pemilik
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="p-3 rounded-2xl bg-[#E6F7F1] text-[#0F9D6E] text-[12.5px] font-medium flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              {proposals.length === 0 ? (
                <p className="text-[13.5px] text-[#52525B]">
                  Belum ada proposal mahasiswa yang masuk untuk proyek ini.
                </p>
              ) : (
                <div className="space-y-3">
                  {proposals.map((prop) => (
                    <div
                      key={prop.id}
                      className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[14.5px] text-[#141416]">
                            {prop.studentName}
                          </p>
                          <p className="text-[12px] text-[#52525B]">
                            {prop.studentCampus || 'Mahasiswa Terverifikasi'} · Status:{' '}
                            <strong>{prop.status}</strong>
                          </p>
                        </div>
                        {prop.decrypted && (
                          <div className="text-right">
                            <p className="font-bold text-[15px] text-[#141416] tabular-nums">
                              {formatIdr(prop.decrypted.bidAmountIdr)}
                            </p>
                            <p className="text-[11.5px] text-[#52525B]">
                              Estimasi {prop.decrypted.durationDays} hari
                            </p>
                          </div>
                        )}
                      </div>

                      {prop.decrypted ? (
                        <p className="text-[13px] text-[#52525B] whitespace-pre-line">
                          {prop.decrypted.strategyPitch}
                        </p>
                      ) : (
                        <p className="text-[12.5px] text-[#E05A47]">
                          Isi proposal terenkripsi tidak dapat didekripsi pada lingkungan ini.
                        </p>
                      )}

                      {isOwner && project.status === 'OPEN' && prop.status === 'SUBMITTED' && (
                        <button
                          type="button"
                          disabled={selectingId === prop.id}
                          onClick={() => void handleSelectProposal(prop.id)}
                          className="px-4 py-2 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[12.5px] font-semibold disabled:opacity-50"
                        >
                          {selectingId === prop.id
                            ? 'Membuat Pesanan...'
                            : 'Pilih Proposal & Buat Pesanan'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Anggaran & Form Ajukan Proposal */}
        <aside className="space-y-4">
          <div className="neu-surface rounded-[28px] p-6 space-y-4 sticky top-24">
            <div>
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#78716C]">
                Anggaran Proyek
              </span>
              <p className="text-[28px] font-bold text-[#141416] tabular-nums mt-0.5">
                {formatIdr(project.budgetIdr)}
              </p>
              <p className="text-[12px] text-[#52525B] mt-1">
                {project.proposalCount} proposal terenkripsi telah masuk.
              </p>
            </div>

            {!isOwner && project.status === 'OPEN' && (
              currentUser ? (
                isVerified ? (
                  <ProposalBidForm
                    projectId={project.id}
                    maxBudgetIdr={project.budgetIdr}
                  />
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FEF3C7] text-[#92400E] text-[12.5px] space-y-2.5">
                    <p className="font-semibold">
                      Khusus Mahasiswa Aktif Terverifikasi
                    </p>
                    <p>
                      Lakukan verifikasi email <strong>.ac.id</strong> atau foto KTM untuk
                      mengajukan proposal terenkripsi.
                    </p>
                    <Link
                      href="/verifikasi-mahasiswa"
                      className="inline-block px-4 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[12px] font-semibold"
                    >
                      Verifikasi Sekarang
                    </Link>
                  </div>
                )
              ) : (
                <Link
                  href="/masuk?notice=Silakan+masuk+untuk+mengajukan+proposal+proyek."
                  className="block w-full py-3 rounded-full bg-[#141416] text-center text-[#F7F6F2] text-[13.5px] font-semibold"
                >
                  Masuk untuk Melamar Proyek
                </Link>
              )
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ProjectDetailClient;
