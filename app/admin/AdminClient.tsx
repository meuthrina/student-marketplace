'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';
import { mockServices } from '@/lib/mockData';

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  university: string;
  isVerifiedStudent: boolean;
  isAdmin: boolean;
}

interface AdminServiceRow {
  id: string;
  title: string;
  sellerName: string;
  university: string;
  priceIdr: number;
  active: boolean;
}

interface AdminTicketRow {
  id: string;
  orderId: string;
  category: string;
  summary: string;
  status: 'Dalam Mediasi' | 'Selesai';
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

/**
 * AdminPage (/admin) — Panel Administrator Sistem (Dilindungi RBAC Role Admin)
 *
 * 3 Tab Moderasi sesuai spesifikasi Canvas:
 * 1. Pengguna & Verifikasi (.ac.id)
 * 2. Moderasi Jasa
 * 3. Tiket Komplain & Escrow
 */
export default function AdminPage() {
  const { accountType, isLoadingSession } = useRole();
  const [tab, setTab] = useState<'users' | 'services' | 'tickets'>('users');

  const [users, setUsers] = useState<AdminUserRow[]>([
    {
      id: 'usr-umum',
      name: 'Raka Pratama',
      email: 'user@gmail.com',
      university: 'Universitas Indonesia',
      isVerifiedStudent: false,
      isAdmin: false,
    },
    {
      id: 'usr-mhs',
      name: 'Alya Putri Rahmawati',
      email: 'alya.putri@student.universitaspertamina.ac.id',
      university: 'Universitas Pertamina',
      isVerifiedStudent: true,
      isAdmin: false,
    },
    {
      id: 'usr-admin',
      name: 'Admin Studance',
      email: 'admin@studance.id',
      university: 'Studance HQ',
      isVerifiedStudent: false,
      isAdmin: true,
    },
  ]);

  const [services, setServices] = useState<AdminServiceRow[]>(() =>
    mockServices.slice(0, 6).map((s) => ({
      id: s.id,
      title: s.title,
      sellerName: s.studentName,
      university: s.campusName,
      priceIdr: s.price,
      active: true,
    }))
  );

  const [tickets, setTickets] = useState<AdminTicketRow[]>([
    {
      id: 'TKT-408',
      orderId: 'ORD-2026-881',
      category: 'Hasil Tidak Sesuai Scope',
      summary:
        'Permintaan klarifikasi jumlah responden demografi fakultas ekonomi sebelum dana Escrow dicairkan.',
      status: 'Dalam Mediasi',
    },
    {
      id: 'TKT-401',
      orderId: 'ORD-2026-811',
      category: 'Kesepakatan Scope',
      summary:
        'Permintaan pembatalan sebelum pengerjaan dimulai, dana telah dikembalikan ke saldo refund klien.',
      status: 'Selesai',
    },
  ]);

  if (isLoadingSession) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#78716C]">
        Memverifikasi otorisasi Administrator...
      </div>
    );
  }

  // Penegakan RBAC Least Privilege: hanya akun berstatus Admin yang diizinkan
  if (accountType !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center mx-auto">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="font-editorial text-[34px] text-[#141416]">
          Akses Khusus Administrator
        </h1>
        <p className="text-[14px] text-[#52525B]">
          Akun Anda tidak memiliki hak istimewa Administrator Sistem (RBAC Least
          Privilege).
        </p>
        <Link
          href="/beranda"
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#141416]">
          🛡️ Panel Administrator Sistem
        </span>
        <h1 className="font-editorial text-[40px] leading-tight mt-1 text-[#141416]">
          Manajemen Studance
        </h1>
      </div>

      <div className="neu-inset p-1.5 rounded-2xl inline-flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
            tab === 'users'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Pengguna &amp; Verifikasi
        </button>
        <button
          type="button"
          onClick={() => setTab('services')}
          className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
            tab === 'services'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Moderasi Jasa
        </button>
        <button
          type="button"
          onClick={() => setTab('tickets')}
          className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
            tab === 'tickets'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Tiket Komplain &amp; Escrow
        </button>
      </div>

      {tab === 'users' && (
        <div className="neu-surface rounded-[26px] divide-y divide-[#141416]/8">
          {users.map((u) => (
            <div
              key={u.id}
              className="p-5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-semibold text-[14.5px] text-[#141416]">
                  {u.name}{' '}
                  <span className="text-[12px] text-[#78716C]">
                    ({u.email})
                  </span>
                </p>
                <p className="text-[12.5px] text-[#52525B]">
                  {u.isAdmin
                    ? 'Administrator Sistem'
                    : u.isVerifiedStudent
                    ? `Mahasiswa Verified · ${u.university}`
                    : 'User Umum (Belum Verifikasi .ac.id)'}
                </p>
              </div>
              {!u.isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setUsers((prev) =>
                      prev.map((item) =>
                        item.id === u.id
                          ? {
                              ...item,
                              isVerifiedStudent: !item.isVerifiedStudent,
                            }
                          : item
                      )
                    )
                  }
                  className={`px-4 py-2 rounded-full text-[12.5px] font-semibold ${
                    u.isVerifiedStudent
                      ? 'bg-[#FEE2E2] text-[#E05A47]'
                      : 'bg-[#E6F7F1] text-[#0F9D6E]'
                  }`}
                >
                  {u.isVerifiedStudent
                    ? 'Cabut Verifikasi'
                    : 'Setujui Verified 🎓'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'services' && (
        <div className="neu-surface rounded-[26px] divide-y divide-[#141416]/8">
          {services.map((s) => (
            <div
              key={s.id}
              className="p-5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-semibold text-[14.5px] text-[#141416]">
                  {s.title}
                </p>
                <p className="text-[12.5px] text-[#52525B] tabular-nums">
                  {s.sellerName} ({s.university}) · {formatIDR(s.priceIdr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setServices((prev) =>
                    prev.map((item) =>
                      item.id === s.id
                        ? { ...item, active: !item.active }
                        : item
                    )
                  )
                }
                className={`px-4 py-2 rounded-full text-[12.5px] font-semibold ${
                  s.active
                    ? 'bg-[#EFECE6] text-[#141416]'
                    : 'bg-[#0F9D6E] text-white'
                }`}
              >
                {s.active ? 'Nonaktifkan Listing' : 'Tayangkan Kembali'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="neu-surface rounded-[26px] divide-y divide-[#141416]/8">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="p-5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-semibold text-[14.5px] text-[#141416]">
                  #{t.id} · {t.category} ({t.orderId})
                </p>
                <p className="text-[13px] text-[#52525B]">{t.summary}</p>
              </div>
              {t.status !== 'Selesai' ? (
                <button
                  type="button"
                  onClick={() =>
                    setTickets((prev) =>
                      prev.map((item) =>
                        item.id === t.id ? { ...item, status: 'Selesai' } : item
                      )
                    )
                  }
                  className="px-4 py-2 rounded-full bg-[#0F9D6E] text-white text-[12.5px] font-semibold"
                >
                  Selesaikan Sengketa
                </button>
              ) : (
                <span className="px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-semibold">
                  Selesai
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
