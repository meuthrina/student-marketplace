'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  Globe,
  Building2,
  Trash2,
  Edit3,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

export interface MyProjectItem {
  id: string;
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
}

export interface ProyekSayaClientProps {
  initialProjects: MyProjectItem[];
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProyekSayaClient({ initialProjects }: ProyekSayaClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [editing, setEditing] = useState<MyProjectItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const openEdit = (p: MyProjectItem) => {
    setEditing(p);
    setEditTitle(p.title);
    setEditDesc(p.description);
    setError('');
    setSuccess('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setIsBusy(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/v1/proyek/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDesc.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        detail?: string;
        title?: string;
        description?: string;
      } | null;

      if (!response.ok) {
        setError(data?.detail || 'Gagal memperbarui proyek.');
        return;
      }

      setProjects((prev) =>
        prev.map((p) =>
          p.id === editing.id
            ? { ...p, title: data?.title ?? editTitle, description: data?.description ?? editDesc }
            : p
        )
      );
      setEditing(null);
      setSuccess('Proyek berhasil diperbarui.');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCancelProject = async (projectId: string) => {
    setIsBusy(true);
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/api/v1/proyek/${projectId}`, {
        method: 'DELETE',
      });
      if (!response.ok && response.status !== 204) {
        const data = (await response.json().catch(() => null)) as { detail?: string } | null;
        setError(data?.detail || 'Gagal membatalkan proyek.');
        return;
      }

      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, status: 'CANCELLED', depositStatus: 'REFUNDED' } : p
        )
      );
      setSuccess('Proyek dibatalkan dan deposit pra-order telah dikembalikan ke saldo refund.');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            Kelola Kebutuhan Proyek
          </span>
          <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416]">
            Proyek Saya
          </h1>
        </div>
        <Link
          href="/posting-proyek"
          className="px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold self-start sm:self-auto"
        >
          Posting Proyek Baru
        </Link>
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

      {editing && (
        <form
          onSubmit={(e) => void handleSaveEdit(e)}
          className="neu-surface rounded-[28px] p-6 space-y-4"
        >
          <h2 className="text-[16px] font-bold text-[#141416]">Edit Proyek</h2>
          <div>
            <label htmlFor="edit-proj-title" className="text-[12px] font-semibold text-[#141416] block mb-1">
              Judul Proyek
            </label>
            <input
              id="edit-proj-title"
              type="text"
              required
              minLength={5}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] outline-none"
            />
          </div>
          <div>
            <label htmlFor="edit-proj-desc" className="text-[12px] font-semibold text-[#141416] block mb-1">
              Deskripsi
            </label>
            <textarea
              id="edit-proj-desc"
              rows={3}
              required
              minLength={20}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold disabled:opacity-50"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-5 py-2.5 rounded-full bg-[#EFECE6] text-[#141416] text-[13px] font-semibold"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="neu-surface rounded-[28px] p-10 text-center space-y-2">
          <Briefcase className="w-8 h-8 text-[#78716C] mx-auto" />
          <p className="font-semibold text-[#141416]">Kamu belum memposting proyek.</p>
          <Link
            href="/posting-proyek"
            className="inline-block mt-2 px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
          >
            Buat Proyek Pertama
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <div
              key={p.id}
              className="neu-surface rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[11px] font-semibold text-[#141416]">
                    {p.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[11px] font-semibold text-[#0F9D6E]">
                    Deposit: {p.depositStatus}
                  </span>
                  {p.visibility === 'CAMPUS_ONLY' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[11px] font-semibold">
                      <Building2 className="w-3 h-3" /> {p.targetCampusDomain}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F7F6F2] text-[#52525B] text-[11px] font-semibold">
                      <Globe className="w-3 h-3" /> Publik
                    </span>
                  )}
                </div>

                <h2 className="font-bold text-[16.5px] text-[#141416] truncate">{p.title}</h2>
                <p className="text-[13px] text-[#52525B] tabular-nums">
                  Anggaran: <strong className="text-[#141416]">{formatIdr(p.budgetIdr)}</strong> ·{' '}
                  {p.proposalCount} proposal masuk
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/cari-proyek/${p.id}`}
                  className="px-4 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Proposal ({p.proposalCount})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                {p.status === 'OPEN' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="px-3.5 py-2 rounded-full bg-[#EFECE6] text-[#141416] text-[12.5px] font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleCancelProject(p.id)}
                      className="px-3.5 py-2 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Batal &amp; Refund
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProyekSayaClient;
