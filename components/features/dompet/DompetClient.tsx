'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wallet,
  Lock,
  RotateCcw,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { parseProblemMessage } from '@/lib/api/client-error';

export interface WalletTxView {
  id: string;
  type: string;
  amountIdr: number;
  balanceBeforeIdr: number;
  balanceAfterIdr: number;
  note: string | null;
  createdAt: string;
}

export interface DompetClientProps {
  initialActiveIdr: number;
  initialHeldIdr: number;
  initialRefundIdr: number;
  initialTransactions: WalletTxView[];
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function DompetClient({
  initialActiveIdr,
  initialHeldIdr,
  initialRefundIdr,
  initialTransactions,
}: DompetClientProps) {
  const router = useRouter();
  const [activeIdr, setActiveIdr] = useState(initialActiveIdr);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [amountIdr, setAmountIdr] = useState('50000');
  const [destinationNote, setDestinationNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [success, setSuccess] = useState('');

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});
    setSuccess('');

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/v1/dompet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountIdr: Number(amountIdr),
          destinationNote: destinationNote.trim(),
        }),
      });
      if (!response.ok) {
        const parsedError = await parseProblemMessage(
          response,
          'Penarikan saldo gagal diproses.'
        );
        if (parsedError.fieldErrors) setFieldErrors(parsedError.fieldErrors);
        setFormError(parsedError.message);
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        id?: string;
        type?: string;
        amountIdr?: number;
        balanceBeforeIdr?: number;
        balanceAfterIdr?: number;
        note?: string | null;
        createdAt?: string;
      } | null;

      if (data?.balanceAfterIdr !== undefined) {
        setActiveIdr(data.balanceAfterIdr);
      }
      if (data?.id && data.createdAt) {
        setTransactions((prev) => [
          {
            id: data.id!,
            type: data.type ?? 'WITHDRAW',
            amountIdr: data.amountIdr ?? Number(amountIdr),
            balanceBeforeIdr: data.balanceBeforeIdr ?? activeIdr,
            balanceAfterIdr: data.balanceAfterIdr ?? activeIdr,
            note: data.note ?? destinationNote.trim(),
            createdAt: data.createdAt!,
          },
          ...prev,
        ]);
      }

      setDestinationNote('');
      setSuccess('Penarikan saldo berhasil dicatat secara atomik di buku besar.');
      router.refresh();
    } catch {
      setFormError('Tidak dapat menghubungi server dompet.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Buku Besar Proteksi Dana
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416]">
          Dompet &amp; Withdraw
        </h1>
      </div>

      {/* 3 Kartu Ringkasan Saldo IDR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="neu-surface rounded-3xl p-6 space-y-2">
          <p className="text-[12.5px] font-semibold text-[#52525B] inline-flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#0F9D6E]" />
            Saldo Aktif
          </p>
          <p className="text-[28px] font-bold text-[#141416] tabular-nums">
            {formatIdr(activeIdr)}
          </p>
          <p className="text-[11.5px] text-[#78716C]">Siap dipakai atau ditarik (withdraw).</p>
        </div>

        <div className="neu-surface rounded-3xl p-6 space-y-2">
          <p className="text-[12.5px] font-semibold text-[#52525B] inline-flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#2563EB]" />
            Dana Ditahan Sementara
          </p>
          <p className="text-[28px] font-bold text-[#141416] tabular-nums">
            {formatIdr(initialHeldIdr)}
          </p>
          <p className="text-[11.5px] text-[#78716C]">
            Terkunci pada proyek aktif / pesanan berjalan.
          </p>
        </div>

        <div className="neu-surface rounded-3xl p-6 space-y-2">
          <p className="text-[12.5px] font-semibold text-[#52525B] inline-flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-[#D97706]" />
            Saldo Refund
          </p>
          <p className="text-[28px] font-bold text-[#141416] tabular-nums">
            {formatIdr(initialRefundIdr)}
          </p>
          <p className="text-[11.5px] text-[#78716C]">
            Pengembalian dari proyek batal atau putusan sengketa.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Tarik Saldo */}
        <form
          onSubmit={(e) => void handleWithdraw(e)}
          className="neu-surface rounded-[28px] p-6 space-y-4 h-fit"
        >
          <h2 className="text-[17px] font-bold text-[#141416] inline-flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4" />
            Tarik Saldo (Withdraw)
          </h2>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12px] font-medium flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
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
              htmlFor="wd-amount"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              Nominal Penarikan (IDR, min. 10.000)
            </label>
            <input
              id="wd-amount"
              type="number"
              required
              min={10000}
              step={1000}
              value={amountIdr}
              onChange={(e) => setAmountIdr(e.target.value)}
              aria-invalid={Boolean(fieldErrors.amountIdr)}
              aria-describedby={fieldErrors.amountIdr ? 'err-wd-amount' : undefined}
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[14px] tabular-nums outline-none"
            />
            {fieldErrors.amountIdr?.[0] && (
              <p id="err-wd-amount" className="text-[12px] text-[#E05A47] mt-1">
                {fieldErrors.amountIdr[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="wd-note"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              Tujuan / Catatan Rekening (Simulasi)
            </label>
            <input
              id="wd-note"
              type="text"
              required
              minLength={5}
              maxLength={200}
              value={destinationNote}
              onChange={(e) => setDestinationNote(e.target.value)}
              aria-invalid={Boolean(fieldErrors.destinationNote)}
              aria-describedby={fieldErrors.destinationNote ? 'err-wd-note' : undefined}
              placeholder="Contoh: Bank Mandiri 1234xxxx a.n. Nadia"
              className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] outline-none"
            />
            {fieldErrors.destinationNote?.[0] && (
              <p id="err-wd-note" className="text-[12px] text-[#E05A47] mt-1">
                {fieldErrors.destinationNote[0]}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13.5px] font-semibold disabled:opacity-50"
          >
            {isSubmitting ? 'Memproses Penarikan...' : 'Ajukan Withdraw'}
          </button>
        </form>

        {/* Tabel Riwayat Mutasi */}
        <div className="lg:col-span-2 neu-surface rounded-[28px] p-6 space-y-4">
          <h2 className="text-[17px] font-bold text-[#141416]">Riwayat Mutasi Dompet</h2>

          {transactions.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-[14px] font-semibold text-[#141416]">
                Belum ada mutasi tercatat pada buku besar dompetmu.
              </p>
              <p className="text-[12.5px] text-[#52525B]">
                Mutasi otomatis muncul saat kamu memesan jasa, memasang deposit proyek,
                menerima pencairan ACC, atau mengajukan withdraw.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] min-w-[560px]">
                <thead>
                  <tr className="border-b border-[#141416]/10 text-[#78716C] text-[11.5px] uppercase">
                    <th className="py-2.5 pr-3">Jenis Mutasi</th>
                    <th className="py-2.5 pr-3">Nominal</th>
                    <th className="py-2.5 pr-3">Saldo Sebelum &rarr; Sesudah</th>
                    <th className="py-2.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141416]/6">
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 pr-3 font-semibold text-[#141416] whitespace-nowrap">
                        {tx.type}
                      </td>
                      <td className="py-3 pr-3 font-bold tabular-nums text-[#141416] whitespace-nowrap">
                        {formatIdr(tx.amountIdr)}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-[#52525B] whitespace-nowrap">
                        {formatIdr(tx.balanceBeforeIdr)} &rarr; {formatIdr(tx.balanceAfterIdr)}
                      </td>
                      <td className="py-3 text-[#52525B] max-w-[220px] truncate">
                        {tx.note || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DompetClient;
