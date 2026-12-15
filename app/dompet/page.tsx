'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRole } from '@/contexts/RoleContext';

type TrxType = 'Pemasukan' | 'Escrow' | 'Withdraw' | 'Refund';

interface TransactionItem {
  id: string;
  type: TrxType;
  title: string;
  amount: number;
  date: string;
  status: string;
}

const INITIAL_TRANSACTIONS: TransactionItem[] = [
  {
    id: 'TRX-901',
    type: 'Pemasukan',
    title: 'Pencairan Escrow #ORD-2026-852',
    amount: 150000,
    date: '12 Des 2026',
    status: 'Berhasil',
  },
  {
    id: 'TRX-902',
    type: 'Escrow',
    title: 'Dana Tertahan #ORD-2026-870',
    amount: 150000,
    date: '13 Des 2026',
    status: 'Tertahan',
  },
  {
    id: 'TRX-903',
    type: 'Withdraw',
    title: 'Penarikan Simulasi ke BCA •••• 4821',
    amount: -200000,
    date: '10 Des 2026',
    status: 'Berhasil',
  },
  {
    id: 'TRX-904',
    type: 'Refund',
    title: 'Pengembalian Pembatalan Scope #ORD-2026-811',
    amount: 65000,
    date: '08 Des 2026',
    status: 'Berhasil',
  },
];

function formatIDR(amount: number): string {
  const num = Number(amount) || 0;
  const prefix = num < 0 ? '-Rp ' : 'Rp ';
  return prefix + Math.abs(num).toLocaleString('id-ID');
}

/**
 * DompetPage (/dompet) — Keuangan & Simulasi Rekening Bersama (Mock Escrow)
 */
export default function DompetPage() {
  const { isAuthenticated } = useRole();
  const [balances, setBalances] = useState({
    active: 650000,
    escrow: 150000,
    refund: 65000,
  });
  const [transactions, setTransactions] =
    useState<TransactionItem[]>(INITIAL_TRANSACTIONS);
  const [filter, setFilter] = useState<'Semua' | TrxType>('Semua');
  const [bank, setBank] = useState('BCA');
  const [accountNo, setAccountNo] = useState('5420918421');
  const [amount, setAmount] = useState<number>(150000);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [notice, setNotice] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <p className="font-editorial text-[34px] text-[#141416]">
          Masuk untuk membuka Dompet
        </p>
        <Link
          href="/masuk?notice=Silakan+masuk+untuk+membuka+Dompet+%26+Mock+Escrow."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Masuk
        </Link>
      </div>
    );
  }

  const filteredTrx = transactions.filter(
    (t) => filter === 'Semua' || t.type === filter
  );

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAmount = Math.min(Math.max(20000, Number(amount)), balances.active);
    if (cleanAmount <= 0 || balances.active < 20000) return;

    setBalances((prev) => ({
      ...prev,
      active: Math.max(0, prev.active - cleanAmount),
    }));
    setTransactions((prev) => [
      {
        id: 'TRX-' + Math.floor(905 + Math.random() * 90),
        type: 'Withdraw',
        title: `Penarikan Simulasi ke ${bank} •••• ${accountNo.slice(-4)}`,
        amount: -cleanAmount,
        date: 'Hari ini',
        status: 'Berhasil (Mock)',
      },
      ...prev,
    ]);
    setShowWithdraw(false);
    setNotice(
      `Simulasi penarikan ${formatIDR(cleanAmount)} ke ${bank} berhasil dicatat.`
    );
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
            Keuangan &amp; Rekening Bersama (Mock Escrow)
          </span>
          <h1 className="font-editorial text-[40px] sm:text-[48px] leading-tight mt-1 text-[#141416]">
            Dompet &amp; Withdraw
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowWithdraw((o) => !o)}
          className="px-5 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A]"
        >
          {showWithdraw ? 'Tutup Form Withdraw' : 'Tarik Dana (Withdraw)'}
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 text-[#0F9D6E] text-[13px] font-semibold"
        >
          {notice}
        </div>
      )}

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="neu-card rounded-[24px] p-5">
          <span className="text-[12px] text-[#78716C]">
            Saldo Aktif (Siap Tarik)
          </span>
          <p className="text-[26px] font-bold tabular-nums text-[#0F9D6E] mt-1">
            {formatIDR(balances.active)}
          </p>
        </div>
        <div className="neu-card rounded-[24px] p-5">
          <span className="text-[12px] text-[#78716C]">
            Dana Tertahan di Escrow
          </span>
          <p className="text-[26px] font-bold tabular-nums text-[#141416] mt-1">
            {formatIDR(balances.escrow)}
          </p>
        </div>
        <div className="neu-card rounded-[24px] p-5">
          <span className="text-[12px] text-[#78716C]">Saldo Refund Klien</span>
          <p className="text-[26px] font-bold tabular-nums text-[#D97706] mt-1">
            {formatIDR(balances.refund)}
          </p>
        </div>
      </div>

      {showWithdraw && (
        <form
          onSubmit={handleWithdraw}
          className="neu-surface rounded-[26px] p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label
              htmlFor="wd-bank"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              Bank / E-Wallet
            </label>
            <select
              id="wd-bank"
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              className="w-full neu-inset rounded-xl px-3 py-2.5 text-[13.5px] text-[#141416] outline-none"
            >
              {['BCA', 'Mandiri', 'BNI', 'BRI', 'GoPay', 'OVO', 'DANA'].map(
                (b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="wd-acc"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              No. Rekening / HP
            </label>
            <input
              id="wd-acc"
              type="text"
              required
              value={accountNo}
              onChange={(e) => setAccountNo(e.target.value)}
              className="w-full neu-inset rounded-xl px-3 py-2.5 text-[13.5px] text-[#141416] tabular-nums outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="wd-amount"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              Nominal (IDR)
            </label>
            <input
              id="wd-amount"
              type="number"
              min={20000}
              max={Math.max(20000, balances.active)}
              required
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full neu-inset rounded-xl px-3 py-2.5 text-[13.5px] text-[#141416] tabular-nums outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={balances.active < 20000}
            className="py-2.5 px-5 rounded-full bg-[#0F9D6E] hover:bg-[#065F46] text-white text-[13.5px] font-semibold disabled:opacity-50"
          >
            Konfirmasi Tarik
          </button>
        </form>
      )}

      {/* Riwayat Mutasi */}
      <div className="neu-surface rounded-[26px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[#141416]">
            Riwayat Mutasi
          </h2>
          <div className="neu-inset p-1 rounded-xl inline-flex flex-wrap gap-1">
            {(
              ['Semua', 'Pemasukan', 'Escrow', 'Withdraw', 'Refund'] as const
            ).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-colors ${
                  filter === f
                    ? 'bg-white text-[#141416] shadow-sm'
                    : 'text-[#52525B]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#141416]/8">
          {filteredTrx.map((t) => (
            <div
              key={t.id}
              className="py-3.5 flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-[14px] font-semibold text-[#141416]">
                  {t.title}
                </p>
                <p className="text-[12px] text-[#78716C]">
                  {t.type} · {t.date} · {t.status}
                </p>
              </div>
              <span
                className={`text-[14.5px] font-bold tabular-nums ${
                  t.amount < 0 ? 'text-[#E05A47]' : 'text-[#0F9D6E]'
                }`}
              >
                {t.amount > 0 ? '+' : ''}
                {formatIDR(t.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
