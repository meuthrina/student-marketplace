'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ClipboardList,
  Upload,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Download,
  BadgeCheck,
} from 'lucide-react';
import { parseProblemMessage } from '@/lib/api/client-error';

export interface OrderWorkspaceItem {
  id: string;
  orderType: 'SERVICE' | 'PROJECT';
  title: string;
  counterpartyName: string;
  amountIdr: number;
  status: string;
  deliverableNote: string | null;
  deliverableFileId: string | null;
  deliverableSha256: string | null;
  hasCompletionProof: boolean;
  completionKeyId: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface PesananWorkspaceProps {
  clientOrders: OrderWorkspaceItem[];
  providerOrders: OrderWorkspaceItem[];
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const DISPUTABLE_STATUSES = new Set([
  'PAID_HELD',
  'IN_PROGRESS',
  'DELIVERED',
  'REVISION_REQUESTED',
]);

export function PesananWorkspace({
  clientOrders,
  providerOrders,
}: PesananWorkspaceProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'CLIENT' | 'PROVIDER'>('CLIENT');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // State unggah deliverables per order
  const [noteByOrder, setNoteByOrder] = useState<Record<string, string>>({});
  const [fileByOrder, setFileByOrder] = useState<Record<string, File | null>>({});

  // State komplain per order
  const [disputeOpenId, setDisputeOpenId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const activeList = tab === 'CLIENT' ? clientOrders : providerOrders;

  const handleUploadDeliverables = async (orderId: string, e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const file = fileByOrder[orderId];
    const note = (noteByOrder[orderId] ?? '').trim();

    if (!file) {
      setError('Pilih berkas deliverables (.pdf, .png, atau .jpg) terlebih dahulu.');
      return;
    }
    if (note.length < 10) {
      setError('Catatan deliverables minimal 10 karakter.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('deliverableNote', note);

    setBusyId(orderId);
    try {
      const response = await fetch(`/api/v1/pesanan/${orderId}/deliverables`, {
        method: 'PATCH',
        body: formData,
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Gagal mengunggah deliverables.'
        );
        setError(parsedError.message);
        return;
      }

      setSuccess('Deliverables berhasil diunggah, di-hash SHA-256, dan status menjadi DELIVERED.');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server unggah deliverables.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveAcc = async (orderId: string) => {
    setError('');
    setSuccess('');
    setBusyId(orderId);
    try {
      const response = await fetch(`/api/v1/pesanan/${orderId}/acc`, {
        method: 'PATCH',
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Gagal menyetujui pesanan.'
        );
        setError(parsedError.message);
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        completionProof?: { keyId?: string };
      } | null;

      setSuccess(
        `Pesanan disetujui (ACC)! Saldo dicairkan dan bukti portofolio Ed25519 diterbitkan (${data?.completionProof?.keyId ?? 'aktif'}).`
      );
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenDispute = async (orderId: string, e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (disputeReason.trim().length < 20) {
      setError('Alasan komplain/sengketa minimal 20 karakter.');
      return;
    }

    setBusyId(orderId);
    try {
      const response = await fetch(`/api/v1/pesanan/${orderId}/komplain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: disputeReason.trim() }),
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Gagal mengajukan tiket komplain.'
        );
        setError(parsedError.message);
        return;
      }

      setDisputeOpenId(null);
      setDisputeReason('');
      setSuccess('Tiket komplain dibuka. Dana dibekukan hingga putusan Admin Mediator.');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Ruang Kerja &amp; Proteksi Dana
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416]">
          Pesanan Saya
        </h1>
      </div>

      {/* Tabs: Sebagai Klien / Sebagai Penyedia Jasa */}
      <div
        role="tablist"
        aria-label="Filter Peran Pesanan"
        className="inline-flex p-1 rounded-full bg-[#EFECE6] border border-[#141416]/5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'CLIENT'}
          onClick={() => {
            setTab('CLIENT');
            setError('');
            setSuccess('');
          }}
          className={`px-5 py-2 rounded-full text-[13px] font-semibold transition-colors ${
            tab === 'CLIENT'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          Sebagai Klien ({clientOrders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'PROVIDER'}
          onClick={() => {
            setTab('PROVIDER');
            setError('');
            setSuccess('');
          }}
          className={`px-5 py-2 rounded-full text-[13px] font-semibold transition-colors ${
            tab === 'PROVIDER'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          Sebagai Penyedia Jasa ({providerOrders.length})
        </button>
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

      {activeList.length === 0 ? (
        <div className="neu-surface rounded-[28px] p-10 text-center space-y-3">
          <ClipboardList className="w-8 h-8 text-[#78716C] mx-auto" />
          <p className="font-semibold text-[#141416]">
            Belum ada pesanan pada tab {tab === 'CLIENT' ? 'Klien' : 'Penyedia Jasa'}.
          </p>
          <p className="text-[13px] text-[#52525B] max-w-md mx-auto">
            {tab === 'CLIENT'
              ? 'Jelajahi katalog jasa mahasiswa terverifikasi atau posting kebutuhan proyek untuk memulai pesanan dengan Proteksi Dana.'
              : 'Lengkapi layanan di etalase jasa atau kirim proposal pada papan proyek agar pesanan masuk tampil di sini.'}
          </p>
          <div className="pt-1">
            <Link
              href={tab === 'CLIENT' ? '/cari-jasa' : '/etalase-saya'}
              className="inline-flex px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
            >
              {tab === 'CLIENT' ? 'Cari Jasa Sekarang' : 'Buka Etalase Saya'}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((order) => {
            const isBusy = busyId === order.id;
            const canUpload =
              tab === 'PROVIDER' &&
              ['PAID_HELD', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(order.status);
            const canAcc = tab === 'CLIENT' && order.status === 'DELIVERED';
            const canDispute = DISPUTABLE_STATUSES.has(order.status);

            return (
              <article
                key={order.id}
                className="neu-surface rounded-[28px] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[11px] font-semibold text-[#141416]">
                        {order.orderType}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[11px] font-semibold text-[#0F9D6E]">
                        {order.status}
                      </span>
                    </div>
                    <h2 className="font-bold text-[17px] text-[#141416]">{order.title}</h2>
                    <p className="text-[12.5px] text-[#52525B]">
                      {tab === 'CLIENT' ? 'Penyedia:' : 'Klien:'}{' '}
                      <strong className="text-[#141416]">{order.counterpartyName}</strong>
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[11px] text-[#78716C]">Nilai Pesanan</p>
                    <p className="font-bold text-[18px] text-[#141416] tabular-nums">
                      {formatIdr(order.amountIdr)}
                    </p>
                  </div>
                </div>

                {/* Info Deliverables */}
                {(order.deliverableNote || order.deliverableFileId || order.deliverableSha256) && (
                  <div className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 space-y-1.5 text-[13px]">
                    {order.deliverableNote && (
                      <p className="text-[#141416] whitespace-pre-line">{order.deliverableNote}</p>
                    )}
                    {order.deliverableSha256 && (
                      <p className="font-mono text-[11px] text-[#52525B] break-all">
                        SHA-256: {order.deliverableSha256}
                      </p>
                    )}
                    {order.deliverableFileId && (
                      <a
                        href={`/api/v1/berkas/${order.deliverableFileId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2563EB] hover:underline pt-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Unduh Berkas Deliverables
                      </a>
                    )}
                  </div>
                )}

                {order.hasCompletionProof && (
                  <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F9D6E]">
                    <BadgeCheck className="w-4 h-4" />
                    Bukti portofolio Ed25519 terbit ({order.completionKeyId})
                  </p>
                )}

                {/* Form Unggah Deliverables (Penyedia Jasa) */}
                {canUpload && (
                  <form
                    onSubmit={(e) => void handleUploadDeliverables(order.id, e)}
                    className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 space-y-3"
                  >
                    <p className="text-[12.5px] font-bold text-[#141416] inline-flex items-center gap-1.5">
                      <Upload className="w-4 h-4" /> Unggah Hasil Kerja (Deliverables)
                    </p>
                    <div>
                      <label
                        htmlFor={`deliv-file-${order.id}`}
                        className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
                      >
                        Berkas (.pdf, .png, .jpg)
                      </label>
                      <input
                        id={`deliv-file-${order.id}`}
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        required
                        onChange={(e) =>
                          setFileByOrder((prev) => ({
                            ...prev,
                            [order.id]: e.target.files?.[0] ?? null,
                          }))
                        }
                        className="w-full text-[12.5px] file:mr-3 file:rounded-full file:border-0 file:bg-[#141416] file:px-3.5 file:py-1.5 file:text-[12px] file:font-semibold file:text-[#F7F6F2]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`deliv-note-${order.id}`}
                        className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
                      >
                        Catatan Hasil Kerja (min. 10 karakter)
                      </label>
                      <textarea
                        id={`deliv-note-${order.id}`}
                        rows={2}
                        required
                        minLength={10}
                        value={noteByOrder[order.id] ?? ''}
                        onChange={(e) =>
                          setNoteByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        className="w-full neu-inset rounded-xl px-3.5 py-2 text-[13px] outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold disabled:opacity-50"
                    >
                      {isBusy ? 'Mengunggah...' : 'Kirim Deliverables'}
                    </button>
                  </form>
                )}

                {/* Aksi Klien & Komplain */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {canAcc && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleApproveAcc(order.id)}
                      className="px-5 py-2.5 rounded-full bg-[#0F9D6E] hover:bg-[#0B845C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isBusy ? 'Memproses ACC...' : 'ACC / Setujui Hasil Kerja'}
                    </button>
                  )}

                  {canDispute && (
                    <button
                      type="button"
                      onClick={() =>
                        setDisputeOpenId((curr) => (curr === order.id ? null : order.id))
                      }
                      className="px-4 py-2.5 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      Ajukan Komplain
                    </button>
                  )}
                </div>

                {disputeOpenId === order.id && (
                  <form
                    onSubmit={(e) => void handleOpenDispute(order.id, e)}
                    className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#E05A47]/20 space-y-3"
                  >
                    <label
                      htmlFor={`dispute-reason-${order.id}`}
                      className="text-[12px] font-semibold text-[#991B1B] block"
                    >
                      Jelaskan alasan komplain / sengketa (min. 20 karakter)
                    </label>
                    <textarea
                      id={`dispute-reason-${order.id}`}
                      rows={3}
                      required
                      minLength={20}
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      className="w-full rounded-xl border border-[#E05A47]/30 bg-white px-3.5 py-2 text-[13px] outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="px-4 py-2 rounded-full bg-[#E05A47] text-white text-[12.5px] font-semibold disabled:opacity-50"
                      >
                        Kirim Tiket Komplain
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisputeOpenId(null)}
                        className="px-4 py-2 rounded-full bg-white text-[#141416] text-[12.5px] font-semibold"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PesananWorkspace;
