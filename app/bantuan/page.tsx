'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const FAQS = [
  {
    q: 'Bagaimana cara kerja Escrow di Studance?',
    a: 'Dana pembayaran disimpan sementara di Rekening Bersama Studance dan baru dicairkan ke mahasiswa setelah kamu menekan tombol ACC di Order Workspace.',
  },
  {
    q: 'Apa fungsi Sakelar Status Aktif / Sibuk?',
    a: 'Mahasiswa dapat menjeda penerimaan pesanan baru saat pekan ujian tanpa harus menghapus etalase jasa mereka.',
  },
  {
    q: 'Apa itu Sealed Proposal Vault?',
    a: 'Setiap proposal penawaran proyek disegel kriptografis menggunakan AES-256-GCM dan SHA-256 agar mahasiswa lain tidak dapat mengintip atau melakukan underbidding.',
  },
];

function BantuanContent() {
  const searchParams = useSearchParams();
  const prefillOrderId = searchParams.get('orderId') || '';

  const [orderId, setOrderId] = useState(prefillOrderId);
  const [category, setCategory] = useState('Keterlambatan Pengerjaan');
  const [summary, setSummary] = useState('');
  const [tickets, setTickets] = useState([
    {
      id: 'TKT-401',
      orderId: 'ORD-2026-811',
      category: 'Kesepakatan Scope',
      summary:
        'Permintaan pembatalan sepihak sebelum pengerjaan dimulai, dana telah dikembalikan via Escrow.',
      status: 'Selesai',
    },
  ]);

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-8">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#E05A47]">
          Trust &amp; Safety
        </span>
        <h1 className="font-editorial text-[40px] sm:text-[48px] leading-tight mt-1 text-[#141416]">
          Pusat Bantuan &amp; Komplain
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!summary.trim()) return;
            setTickets((prev) => [
              {
                id: 'TKT-' + Math.floor(402 + Math.random() * 500),
                orderId: orderId.trim() || 'UMUM',
                category,
                summary: summary.trim(),
                status: 'Dalam Mediasi',
              },
              ...prev,
            ]);
            setSummary('');
          }}
          className="lg:col-span-7 neu-surface rounded-[28px] p-6 sm:p-7 space-y-4"
        >
          <h2 className="text-[17px] font-semibold text-[#141416]">
            Form Tiket Mediasi Sengketa / Komplain
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="help-order"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                ID Pesanan (Opsional)
              </label>
              <input
                id="help-order"
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="ORD-2026-..."
                className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#141416] outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="help-cat"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                Kategori Masalah
              </label>
              <select
                id="help-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full neu-inset rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#141416] outline-none"
              >
                <option>Keterlambatan Pengerjaan</option>
                <option>Hasil Tidak Sesuai Scope</option>
                <option>Kendala Pencairan Escrow</option>
                <option>Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="help-summary"
              className="text-[12px] font-semibold text-[#141416] block mb-1"
            >
              Kronologi Singkat
            </label>
            <textarea
              id="help-summary"
              rows={4}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Jelaskan kendala yang dialami agar tim mediator dapat membantu..."
              className="w-full neu-inset rounded-2xl p-3.5 text-[13.5px] text-[#141416] outline-none"
            />
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold hover:bg-[#27272A]"
          >
            Kirim Tiket Mediasi
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          <div className="neu-surface rounded-[26px] p-6 space-y-3">
            <h3 className="font-semibold text-[15px] text-[#141416]">
              Pertanyaan Umum (FAQ)
            </h3>
            {FAQS.map((f, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-white border border-[#141416]/6"
              >
                <p className="text-[13px] font-semibold text-[#141416]">
                  {f.q}
                </p>
                <p className="text-[12.5px] text-[#52525B] mt-1">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="neu-surface rounded-[26px] p-6 space-y-3">
            <h3 className="font-semibold text-[15px] text-[#141416]">
              Riwayat Tiket Saya
            </h3>
            {tickets.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-2xl bg-white border border-[#141416]/6"
              >
                <div className="flex justify-between text-[12px]">
                  <span className="font-mono font-semibold text-[#141416]">
                    #{t.id} ({t.orderId})
                  </span>
                  <span className="text-[#0F9D6E] font-semibold">
                    {t.status}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#52525B] mt-1">{t.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BantuanPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#78716C]">
          Memuat Pusat Bantuan...
        </div>
      }
    >
      <BantuanContent />
    </Suspense>
  );
}
