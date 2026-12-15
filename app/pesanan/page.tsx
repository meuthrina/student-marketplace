'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';

interface OrderItem {
  id: string;
  serviceId: string;
  serviceTitle: string;
  packageTier: 'Basic' | 'Plus';
  priceIdr: number;
  clientId: string;
  clientName: string;
  providerId: string;
  providerName: string;
  status:
    | 'Menunggu Persetujuan Scope'
    | 'Escrow Aktif · Dikerjakan'
    | 'Menunggu Review'
    | 'Selesai'
    | 'Ditolak';
  brief: string;
  deadline: string;
  deliverableNote: string;
}

const INITIAL_ORDERS: OrderItem[] = [
  {
    id: 'ORD-2026-881',
    serviceId: 'srv-kuesioner',
    serviceTitle: 'Jasa Isi Kuesioner & Cari Responden Survei Skripsi Valid',
    packageTier: 'Basic',
    priceIdr: 45000,
    clientId: 'usr-umum',
    clientName: 'Raka Pratama',
    providerId: 'usr-ext-1',
    providerName: 'Anisa Salsabila (UI)',
    status: 'Menunggu Review',
    brief:
      'Butuh 30 responden mahasiswa S1 Jabodetabek untuk survei kebiasaan minum kopi.',
    deadline: '16 Des 2026',
    deliverableNote:
      '30 respons valid sudah masuk di Google Form beserta rekap PDF demografi.',
  },
  {
    id: 'ORD-2026-884',
    serviceId: 'srv-pitchdeck',
    serviceTitle: 'Desain Slide Pitch Deck Lomba, Seminar & Presentasi Bisnis',
    packageTier: 'Plus',
    priceIdr: 260000,
    clientId: 'usr-umum',
    clientName: 'Raka Pratama',
    providerId: 'usr-mhs',
    providerName: 'Alya Putri Rahmawati (Universitas Pertamina)',
    status: 'Menunggu Persetujuan Scope',
    brief:
      'Mohon bantu rapikan 15 slide proposal bisnis untuk pitching investor minggu depan, tema warna hangat.',
    deadline: '19 Des 2026',
    deliverableNote: '',
  },
  {
    id: 'ORD-2026-870',
    serviceId: 'srv-pitchdeck',
    serviceTitle: 'Desain Slide Pitch Deck Lomba, Seminar & Presentasi Bisnis',
    packageTier: 'Basic',
    priceIdr: 150000,
    clientId: 'usr-ext-client',
    clientName: 'Panitia Seminar FEB',
    providerId: 'usr-mhs',
    providerName: 'Alya Putri Rahmawati (Universitas Pertamina)',
    status: 'Escrow Aktif · Dikerjakan',
    brief: '12 slide materi keynote speaker seminar ekonomi kreatif kampus.',
    deadline: '17 Des 2026',
    deliverableNote: '',
  },
];

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

/**
 * PesananPage (/pesanan) — Order Workspace dengan 2 Tab Wajib:
 * 1. Sebagai Klien (Pembeli) — buka workspace, ACC & cairkan Mock Escrow, diskusi chat, atau komplain
 * 2. Sebagai Penyedia Jasa — empty state ajakan verifikasi untuk User Umum, atau manajemen pesanan masuk (Terima/Tolak Scope, Kirim Deliverable) untuk Mahasiswa Terverifikasi
 */
export default function PesananPage() {
  const { isAuthenticated, isVerifiedStudent, accountType } = useRole();
  const [tab, setTab] = useState<'client' | 'provider'>('client');
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-[34px] text-[#141416]">
          Halaman Pesanan
        </h1>
        <p className="text-[14px] text-[#52525B]">
          Masuk untuk memantau pesanan sebagai klien maupun penyedia jasa.
        </p>
        <Link
          href="/masuk?notice=Silakan+masuk+untuk+membuka+Order+Workspace+dan+Pesanan."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Masuk
        </Link>
      </div>
    );
  }

  const updateOrder = (id: string, patch: Partial<OrderItem>, msg: string) => {
    setOrders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setNotice(msg);
  };

  const clientOrders = orders.slice(0, 2);
  const providerOrders = orders.filter((o) => o.providerId === 'usr-mhs');
  const isAdmin = accountType === 'admin';

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20">
      <div className="mb-6">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Aktivitas &amp; Order Workspace
        </span>
        <h1 className="font-editorial text-[40px] sm:text-[48px] leading-tight mt-1 text-[#141416]">
          Pesanan Saya
        </h1>
      </div>

      {notice && (
        <div
          role="status"
          className="mb-5 p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 text-[#0F9D6E] text-[13px] font-semibold"
        >
          {notice}
        </div>
      )}

      {/* 2 Top Tabs Wajib */}
      <div
        role="tablist"
        aria-label="Mode Daftar Pesanan"
        className="neu-inset p-1.5 rounded-2xl inline-flex flex-wrap gap-1.5 mb-7"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'client'}
          onClick={() => setTab('client')}
          className={`px-5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all ${
            tab === 'client'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Sebagai Klien (Pembeli)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'provider'}
          onClick={() => setTab('provider')}
          className={`px-5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all ${
            tab === 'provider'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Sebagai Penyedia Jasa
        </button>
      </div>

      {tab === 'client' ? (
        <div className="space-y-4">
          {clientOrders.length === 0 ? (
            <div className="neu-inset rounded-3xl p-10 text-center">
              <p className="text-[15px] font-semibold text-[#141416]">
                Belum ada pesanan sebagai klien.
              </p>
              <Link
                href="/cari-jasa"
                className="inline-block mt-3 px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
              >
                Cari Jasa Mahasiswa
              </Link>
            </div>
          ) : (
            clientOrders.map((o) => {
              const isOpen = expandedOrderId === o.id;
              return (
                <div
                  key={o.id}
                  className="neu-card rounded-[24px] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#78716C] mb-1">
                        <span className="font-mono font-semibold text-[#141416]">
                          #{o.id}
                        </span>
                        <span>•</span>
                        <span>Paket {o.packageTier}</span>
                        <span>•</span>
                        <span>Deadline: {o.deadline}</span>
                      </div>
                      <h2 className="text-[16.5px] font-semibold text-[#141416]">
                        {o.serviceTitle}
                      </h2>
                      <p className="text-[13px] text-[#52525B] mt-0.5">
                        Penyedia: {o.providerName}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[11.5px] font-semibold ${
                          o.status === 'Selesai'
                            ? 'bg-[#E6F7F1] text-[#0F9D6E]'
                            : 'bg-[#EFECE6] text-[#141416]'
                        }`}
                      >
                        {o.status}
                      </span>
                      <p className="text-[16px] font-bold tabular-nums mt-1.5 text-[#141416]">
                        {formatIDR(o.priceIdr)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#141416]/8">
                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(isOpen ? null : o.id)}
                      className="px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[12.5px] font-semibold text-[#141416] transition-colors"
                    >
                      {isOpen ? 'Tutup Workspace' : 'Buka Order Workspace'}
                    </button>

                    {o.status !== 'Selesai' && o.status !== 'Ditolak' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateOrder(
                            o.id,
                            { status: 'Selesai' },
                            `Pesanan #${o.id} di-ACC! Dana Mock Escrow ${formatIDR(
                              o.priceIdr
                            )} telah dicairkan.`
                          )
                        }
                        className="px-4 py-2 rounded-full bg-[#0F9D6E] hover:bg-[#065F46] text-white text-[12.5px] font-semibold transition-colors"
                      >
                        ACC &amp; Cairkan Dana
                      </button>
                    )}

                    <Link
                      href={`/chat?context=${encodeURIComponent(
                        `Pesanan #${o.id}`
                      )}`}
                      className="px-4 py-2 rounded-full border border-[#141416]/15 hover:bg-[#EFECE6] text-[12.5px] font-semibold text-[#141416] transition-colors"
                    >
                      Buka Chat
                    </Link>

                    <Link
                      href={`/bantuan?orderId=${encodeURIComponent(o.id)}`}
                      className="px-4 py-2 rounded-full text-[#E05A47] hover:bg-[#FEE2E2]/50 text-[12.5px] font-semibold transition-colors"
                    >
                      Ajukan Komplain
                    </Link>
                  </div>

                  {isOpen && (
                    <div className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 space-y-2 text-[13px] text-[#141416]">
                      <p>
                        <strong>Brief Scope:</strong> {o.brief}
                      </p>
                      <p>
                        <strong>Catatan Deliverable:</strong>{' '}
                        {o.deliverableNote ||
                          'Sedang dalam proses pengerjaan oleh mahasiswa.'}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : !isVerifiedStudent && !isAdmin ? (
        /* Empty State Ajakan Verifikasi Mahasiswa untuk User Umum */
        <div className="neu-surface rounded-[28px] p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center mx-auto">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h2 className="font-editorial text-[30px] text-[#141416]">
            Khusus Mahasiswa Terverifikasi
          </h2>
          <p className="text-[14px] text-[#52525B] max-w-md mx-auto">
            Verifikasi status mahasiswamu (.ac.id / KTM) untuk mulai membuka
            jasa, menerima pesanan, dan mengelola pekerjaan di tab ini.
          </p>
          <Link
            href="/verifikasi-mahasiswa"
            className="inline-block mt-2 px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A]"
          >
            🎓 Verifikasi Mahasiswa Sekarang
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {providerOrders.map((o) => (
            <div
              key={o.id}
              className="neu-card rounded-[24px] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[12px] font-mono font-semibold text-[#78716C]">
                    #{o.id} · Klien: {o.clientName}
                  </span>
                  <h2 className="text-[16.5px] font-semibold text-[#141416] mt-0.5">
                    {o.serviceTitle}
                  </h2>
                  <p className="text-[13px] text-[#52525B] mt-1">
                    Brief: {o.brief}
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EFECE6] text-[#141416] text-[11.5px] font-semibold">
                    {o.status}
                  </span>
                  <p className="text-[16px] font-bold tabular-nums mt-1.5 text-[#141416]">
                    {formatIDR(o.priceIdr)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-[#141416]/8">
                {o.status === 'Menunggu Persetujuan Scope' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateOrder(
                          o.id,
                          { status: 'Escrow Aktif · Dikerjakan' },
                          `Scope #${o.id} disetujui. Mock Escrow aktif dan pengerjaan dimulai.`
                        )
                      }
                      className="px-4 py-2 rounded-full bg-[#0F9D6E] text-white text-[12.5px] font-semibold"
                    >
                      Terima Pesanan (Accept)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateOrder(
                          o.id,
                          { status: 'Ditolak' },
                          `Permintaan #${o.id} ditolak sebelum Escrow dikunci.`
                        )
                      }
                      className="px-4 py-2 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-semibold"
                    >
                      Tolak (Reject)
                    </button>
                  </>
                )}

                {o.status === 'Escrow Aktif · Dikerjakan' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateOrder(
                        o.id,
                        {
                          status: 'Menunggu Review',
                          deliverableNote:
                            'Hasil kerja final telah diunggah ke Order Workspace.',
                        },
                        `Deliverable pesanan #${o.id} berhasil dikirim dan menunggu ACC klien.`
                      )
                    }
                    className="px-4 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[12.5px] font-semibold"
                  >
                    Kirim Hasil Kerja (Submit Deliverable)
                  </button>
                )}

                <Link
                  href={`/chat?context=${encodeURIComponent(
                    `Pesanan #${o.id}`
                  )}`}
                  className="px-4 py-2 rounded-full border border-[#141416]/15 hover:bg-[#EFECE6] text-[12.5px] font-semibold text-[#141416]"
                >
                  Diskusi Klien
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
