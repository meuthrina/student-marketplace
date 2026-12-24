'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, AlertCircle, CheckCircle2 } from 'lucide-react';

export interface ProposalBidFormProps {
  projectId: string;
  maxBudgetIdr: number;
}

/**
 * Form pengajuan proposal terenkripsi (Sealed Proposal Vault — AES-256-GCM).
 * Terhubung ke `POST /api/v1/proyek/[id]/proposal`.
 */
export const ProposalBidForm: React.FC<ProposalBidFormProps> = ({
  projectId,
  maxBudgetIdr,
}) => {
  const router = useRouter();
  const [bidAmountIdr, setBidAmountIdr] = useState(String(Math.max(10000, maxBudgetIdr)));
  const [durationDays, setDurationDays] = useState('7');
  const [strategyPitch, setStrategyPitch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (strategyPitch.trim().length < 30) {
      setError('Strategi pengerjaan minimal 30 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/v1/proyek/${projectId}/proposal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bidAmountIdr: Number(bidAmountIdr),
          durationDays: Number(durationDays),
          strategyPitch: strategyPitch.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        detail?: string;
        errors?: Record<string, string[] | undefined>;
      } | null;

      if (!response.ok) {
        const firstFieldErr = data?.errors
          ? Object.values(data.errors).flat()[0]
          : undefined;
        setError(firstFieldErr || data?.detail || 'Gagal mengirim proposal.');
        return;
      }

      setSuccess('Proposal berhasil dienkripsi (AES-256-GCM) dan dikirim ke pemilik proyek.');
      setStrategyPitch('');
      router.refresh();
    } catch {
      setError('Tidak dapat menghubungi server. Coba beberapa saat lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="pt-4 border-t border-[#141416]/8 space-y-3"
    >
      <p className="text-[12.5px] font-bold text-[#141416] inline-flex items-center gap-1.5">
        <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
        Ajukan Proposal Terenkripsi
      </p>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12px] font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="p-3 rounded-2xl bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-medium flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="prop-amount"
          className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
        >
          Penawaran Biaya (IDR)
        </label>
        <input
          id="prop-amount"
          type="number"
          required
          min={10000}
          step={1000}
          value={bidAmountIdr}
          onChange={(e) => setBidAmountIdr(e.target.value)}
          className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[13.5px] tabular-nums outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="prop-days"
          className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
        >
          Estimasi Durasi (Hari)
        </label>
        <input
          id="prop-days"
          type="number"
          required
          min={1}
          max={365}
          value={durationDays}
          onChange={(e) => setDurationDays(e.target.value)}
          className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[13.5px] tabular-nums outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="prop-pitch"
          className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
        >
          Strategi Pengerjaan (min. 30 karakter)
        </label>
        <textarea
          id="prop-pitch"
          rows={4}
          required
          minLength={30}
          maxLength={5000}
          value={strategyPitch}
          onChange={(e) => setStrategyPitch(e.target.value)}
          placeholder="Jelaskan pendekatan teknis, tahapan kerja, dan relevansi portofoliomu..."
          className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[13px] outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13.5px] font-semibold transition-colors disabled:opacity-50"
      >
        {isSubmitting ? 'Menyegel & Mengirim...' : 'Kirim Proposal (AES-256-GCM)'}
      </button>
    </form>
  );
};

export default ProposalBidForm;
