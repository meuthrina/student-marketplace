'use client';

import React, { useState, useTransition } from 'react';
import {
  Shield,
  FileText,
  Scale,
  Ban,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  resolveDisputeAction,
  reviewKtmAction,
  takedownListingAction,
} from '@/app/admin/actions';

export interface AdminKtmItem {
  id: string;
  userName: string;
  userEmail: string;
  campusName: string | null;
  campusDomain: string | null;
  nim: string | null;
  ktmFileId: string | null;
  createdAt: string;
}

export interface AdminDisputeItem {
  id: string;
  orderId: string;
  orderType: string;
  amountIdr: number;
  openedByName: string;
  reason: string;
  status: string;
  createdAt: string;
}

export interface AdminListingItem {
  id: string;
  listingType: 'SERVICE' | 'PROJECT';
  title: string;
  category: string;
  ownerName: string;
  status: string;
}

export interface AdminClientProps {
  initialKtmQueue: AdminKtmItem[];
  initialDisputes: AdminDisputeItem[];
  initialListings: AdminListingItem[];
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * AdminClient — Panel Validator, Mediator, dan Moderator (tanpa RoleContext / mockServices).
 */
export function AdminClient({
  initialKtmQueue,
  initialDisputes,
  initialListings,
}: AdminClientProps) {
  const [tab, setTab] = useState<'KTM' | 'DISPUTE' | 'MODERASI'>('KTM');
  const [ktmQueue, setKtmQueue] = useState(initialKtmQueue);
  const [disputes, setDisputes] = useState(initialDisputes);
  const [listings, setListings] = useState(initialListings);

  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [takedownReasons, setTakedownReasons] = useState<Record<string, string>>({});

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();

  const handleReviewKtm = (
    verificationId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    setError('');
    setSuccess('');
    const rejectionReason = (rejectReasons[verificationId] ?? '').trim();
    if (decision === 'REJECTED' && rejectionReason.length < 5) {
      setError('Alasan penolakan KTM minimal 5 karakter.');
      return;
    }

    startTransition(async () => {
      const res = await reviewKtmAction({
        verificationId,
        decision,
        ...(decision === 'REJECTED' ? { rejectionReason } : {}),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setKtmQueue((prev) => prev.filter((item) => item.id !== verificationId));
      setSuccess(
        decision === 'APPROVED'
          ? 'Verifikasi KTM disetujui. Status mahasiswa aktif.'
          : 'Pengajuan KTM ditolak dan dicatat di audit log.'
      );
    });
  };

  const handleResolveDispute = (
    disputeId: string,
    decision: 'RESOLVED_RELEASE_PROVIDER' | 'RESOLVED_REFUND_CLIENT'
  ) => {
    setError('');
    setSuccess('');
    const resolutionNote = (disputeNotes[disputeId] ?? '').trim();
    if (resolutionNote.length < 10) {
      setError('Catatan putusan mediasi minimal 10 karakter.');
      return;
    }

    startTransition(async () => {
      const res = await resolveDisputeAction({
        disputeId,
        decision,
        resolutionNote,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDisputes((prev) => prev.filter((item) => item.id !== disputeId));
      setSuccess('Putusan mediasi sengketa berhasil dieksekusi di buku besar.');
    });
  };

  const handleTakedown = (listingType: 'SERVICE' | 'PROJECT', listingId: string) => {
    setError('');
    setSuccess('');
    const reason = (takedownReasons[listingId] ?? '').trim();
    if (reason.length < 10) {
      setError('Alasan takedown minimal 10 karakter.');
      return;
    }

    startTransition(async () => {
      const res = await takedownListingAction({
        listingType,
        listingId,
        reason,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId ? { ...item, status: 'TAKEDOWN' } : item
        )
      );
      setSuccess('Listing berhasil diturunkan (TAKEDOWN) dan dicatat di audit log.');
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center shrink-0">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
            Validator · Mediator · Moderator
          </span>
          <h1 className="font-editorial text-[36px] sm:text-[42px] leading-tight text-[#141416]">
            Panel Administrator
          </h1>
        </div>
      </div>

      {/* 3 Tab */}
      <div
        role="tablist"
        aria-label="Menu Panel Admin"
        className="inline-flex flex-wrap gap-1 p-1 rounded-full bg-[#EFECE6] border border-[#141416]/5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'KTM'}
          onClick={() => {
            setTab('KTM');
            setError('');
          }}
          className={`px-4 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 ${
            tab === 'KTM'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          <FileText className="w-4 h-4" />
          Validasi KTM ({ktmQueue.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'DISPUTE'}
          onClick={() => {
            setTab('DISPUTE');
            setError('');
          }}
          className={`px-4 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 ${
            tab === 'DISPUTE'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          <Scale className="w-4 h-4" />
          Mediasi Sengketa ({disputes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'MODERASI'}
          onClick={() => {
            setTab('MODERASI');
            setError('');
          }}
          className={`px-4 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 ${
            tab === 'MODERASI'
              ? 'bg-[#FFFFFF] text-[#141416] shadow-sm'
              : 'text-[#52525B] hover:text-[#141416]'
          }`}
        >
          <Ban className="w-4 h-4" />
          Moderasi Listing ({listings.length})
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

      {/* TAB 1: VALIDASI KTM */}
      {tab === 'KTM' && (
        <div className="space-y-4">
          {ktmQueue.length === 0 ? (
            <div className="neu-surface rounded-3xl p-8 text-center text-[13.5px] text-[#52525B]">
              Tidak ada pengajuan verifikasi KTM yang menunggu validasi.
            </div>
          ) : (
            ktmQueue.map((item) => (
              <div key={item.id} className="neu-surface rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[15.5px] text-[#141416]">{item.userName}</p>
                    <p className="text-[12.5px] text-[#52525B]">
                      {item.userEmail} · {item.campusName || '-'} ({item.campusDomain || '-'}) · NIM{' '}
                      {item.nim || '-'}
                    </p>
                  </div>
                  {item.ktmFileId && (
                    <a
                      href={`/api/v1/berkas/${item.ktmFileId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[12.5px] font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Tinjau Foto KTM
                    </a>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`reject-${item.id}`}
                    className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
                  >
                    Alasan Penolakan (wajib jika menolak)
                  </label>
                  <input
                    id={`reject-${item.id}`}
                    type="text"
                    value={rejectReasons[item.id] ?? ''}
                    onChange={(e) =>
                      setRejectReasons((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Contoh: Foto KTM buram atau masa berlaku tidak terbaca."
                    className="w-full neu-inset rounded-xl px-3.5 py-2 text-[13px] outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleReviewKtm(item.id, 'APPROVED')}
                    className="px-5 py-2 rounded-full bg-[#0F9D6E] text-white text-[12.5px] font-semibold disabled:opacity-50"
                  >
                    Setujui Verifikasi
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleReviewKtm(item.id, 'REJECTED')}
                    className="px-5 py-2 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-semibold disabled:opacity-50"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: MEDIASI SENGKETA */}
      {tab === 'DISPUTE' && (
        <div className="space-y-4">
          {disputes.length === 0 ? (
            <div className="neu-surface rounded-3xl p-8 text-center text-[13.5px] text-[#52525B]">
              Tidak ada tiket sengketa terbuka saat ini.
            </div>
          ) : (
            disputes.map((d) => (
              <div key={d.id} className="neu-surface rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[15.5px] text-[#141416]">
                      Tiket Sengketa · {d.orderType} #{d.orderId.slice(0, 8)}
                    </p>
                    <p className="text-[12.5px] text-[#52525B]">
                      Dibuka oleh <strong>{d.openedByName}</strong> · Status: {d.status}
                    </p>
                  </div>
                  <p className="font-bold text-[16px] text-[#141416] tabular-nums">
                    {formatIdr(d.amountIdr)}
                  </p>
                </div>

                <p className="p-3.5 rounded-2xl bg-[#F7F6F2] text-[13px] text-[#52525B] whitespace-pre-line">
                  {d.reason}
                </p>

                <div>
                  <label
                    htmlFor={`res-note-${d.id}`}
                    className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
                  >
                    Catatan Putusan Mediasi (min. 10 karakter)
                  </label>
                  <input
                    id={`res-note-${d.id}`}
                    type="text"
                    value={disputeNotes[d.id] ?? ''}
                    onChange={(e) =>
                      setDisputeNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    placeholder="Dasar putusan berdasarkan riwayat chat dan deliverables..."
                    className="w-full neu-inset rounded-xl px-3.5 py-2 text-[13px] outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleResolveDispute(d.id, 'RESOLVED_RELEASE_PROVIDER')}
                    className="px-5 py-2 rounded-full bg-[#0F9D6E] text-white text-[12.5px] font-semibold disabled:opacity-50"
                  >
                    Menangkan Penyedia (Cairkan)
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleResolveDispute(d.id, 'RESOLVED_REFUND_CLIENT')}
                    className="px-5 py-2 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-semibold disabled:opacity-50"
                  >
                    Refund Klien
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: MODERASI LISTING */}
      {tab === 'MODERASI' && (
        <div className="space-y-4">
          {listings.length === 0 ? (
            <div className="neu-surface rounded-3xl p-8 text-center text-[13.5px] text-[#52525B]">
              Belum ada listing jasa atau proyek untuk dimoderasi.
            </div>
          ) : (
            listings.map((item) => (
              <div key={item.id} className="neu-surface rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[11px] font-semibold text-[#141416]">
                        {item.listingType}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[11px] font-semibold text-[#0F9D6E]">
                        {item.status}
                      </span>
                    </div>
                    <p className="font-bold text-[15px] text-[#141416]">{item.title}</p>
                    <p className="text-[12px] text-[#52525B]">
                      {item.category} · Pemilik: {item.ownerName}
                    </p>
                  </div>
                </div>

                {item.status !== 'TAKEDOWN' && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      aria-label={`Alasan takedown untuk ${item.title}`}
                      value={takedownReasons[item.id] ?? ''}
                      onChange={(e) =>
                        setTakedownReasons((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder="Alasan pelanggaran / anti-perjokian (min. 10 karakter)"
                      className="flex-1 neu-inset rounded-xl px-3.5 py-2 text-[13px] outline-none"
                    />
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleTakedown(item.listingType, item.id)}
                      className="px-5 py-2 rounded-full bg-[#E05A47] text-white text-[12.5px] font-semibold disabled:opacity-50 shrink-0"
                    >
                      Takedown
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default AdminClient;
