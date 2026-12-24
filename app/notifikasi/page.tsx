import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { Bell, ShieldCheck, ClipboardList, Wallet } from 'lucide-react';
import { requireSession } from '@/lib/auth/guards';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Notifikasi Aktivitas | Studance',
};


function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function NotifikasiPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+melihat+notifikasi+akun.');
  }

  const [recentOrders, recentWallet] = await Promise.all([
    db.order.findMany({
      where: {
        OR: [
          { clientId: session.userId },
          { providerId: session.userId },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      include: {
        service: { select: { title: true } },
        project: { select: { title: true } },
      },
    }),
    db.wallet.findUnique({
      where: { userId: session.userId },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    }),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Pusat Pembaruan Akun
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416] flex items-center gap-2.5">
          <Bell className="w-7 h-7" />
          Notifikasi &amp; Aktivitas
        </h1>
      </div>

      {/* Status Verifikasi Mahasiswa */}
      <section className="neu-surface rounded-3xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0F9D6E] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[14.5px] text-[#141416]">
              Status Verifikasi Mahasiswa: {session.studentStatus}
            </p>
            <p className="text-[12.5px] text-[#52525B]">
              {session.campusDomain
                ? `Terdaftar pada domain kampus ${session.campusDomain}.`
                : 'Lakukan verifikasi .ac.id atau unggah KTM untuk membuka fitur penyedia jasa.'}
            </p>
          </div>
        </div>
        {session.studentStatus !== 'VERIFIED' && (
          <Link
            href="/verifikasi-mahasiswa"
            className="px-4 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[12px] font-semibold shrink-0"
          >
            Verifikasi
          </Link>
        )}
      </section>

      {/* Pesanan Terbaru */}
      <section className="neu-surface rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[15.5px] text-[#141416] inline-flex items-center gap-2">
            <ClipboardList className="w-4 h-4" /> Pesanan Terbaru
          </h2>
          <Link href="/pesanan" className="text-[12.5px] font-semibold text-[#2563EB] hover:underline">
            Lihat Semua
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="text-[13px] text-[#52525B]">Belum ada pembaruan pesanan.</p>
        ) : (
          <div className="divide-y divide-[#141416]/6">
            {recentOrders.map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                <div className="min-w-0">
                  <p className="font-semibold text-[#141416] truncate">
                    {o.service?.title || o.project?.title || `Pesanan #${o.id.slice(0, 8)}`}
                  </p>
                  <p className="text-[11.5px] text-[#78716C]">
                    {o.orderType} · {new Date(o.updatedAt).toLocaleString('id-ID')}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11px] font-semibold shrink-0">
                  {o.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Transaksi Dompet Terbaru */}
      <section className="neu-surface rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[15.5px] text-[#141416] inline-flex items-center gap-2">
            <Wallet className="w-4 h-4" /> Mutasi Dompet Terakhir
          </h2>
          <Link href="/dompet" className="text-[12.5px] font-semibold text-[#2563EB] hover:underline">
            Buka Dompet
          </Link>
        </div>

        {!recentWallet || recentWallet.transactions.length === 0 ? (
          <p className="text-[13px] text-[#52525B]">Belum ada mutasi saldo tercatat.</p>
        ) : (
          <div className="divide-y divide-[#141416]/6">
            {recentWallet.transactions.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                <div className="min-w-0">
                  <p className="font-semibold text-[#141416]">{tx.type}</p>
                  <p className="text-[11.5px] text-[#78716C] truncate">
                    {tx.note || new Date(tx.createdAt).toLocaleString('id-ID')}
                  </p>
                </div>
                <span className="font-bold text-[#141416] tabular-nums shrink-0">
                  {formatIdr(tx.amountIdr)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export const instant = false;
