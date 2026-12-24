import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { GraduationCap, Shield, BadgeCheck } from 'lucide-react';
import { requireSession } from '@/lib/auth/guards';
import { listProviderProofs } from '@/lib/dal/portofolio';
import { PortfolioVerifyModal } from '@/components/features/portofolio/PortfolioVerifyModal';

export const metadata: Metadata = {
  title: 'Profil & Portofolio Terverifikasi | Studance',
};


function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function ProfilPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+melihat+profil+dan+portofolio.');
  }

  const proofs = await listProviderProofs(session.userId);
  const isVerified = session.studentStatus === 'VERIFIED';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="neu-surface rounded-[32px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center text-[20px] font-bold shrink-0">
            {session.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="space-y-1">
            <h1 className="font-editorial text-[34px] leading-tight text-[#141416]">
              {session.name}
            </h1>
            <p className="text-[13px] text-[#52525B]">{session.email}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11.5px] font-semibold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Mahasiswa Aktif Terverifikasi
                  {session.campusDomain ? ` (${session.campusDomain})` : ''}
                </span>
              )}
              {session.role === 'ADMIN' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[11.5px] font-semibold">
                  <Shield className="w-3 h-3" /> Administrator
                </span>
              )}
              {!isVerified && session.role !== 'ADMIN' && (
                <Link
                  href="/verifikasi-mahasiswa"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11.5px] font-semibold hover:bg-[#FDE68A]"
                >
                  Status: {session.studentStatus} — Verifikasi Sekarang
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dompet"
            className="px-4 py-2.5 rounded-full bg-[#EFECE6] text-[#141416] text-[13px] font-semibold"
          >
            Dompet
          </Link>
          <Link
            href="/pesanan"
            className="px-4 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
          >
            Pesanan
          </Link>
        </div>
      </div>

      {/* Portofolio Bertanda Tangan Digital Ed25519 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
              Platform-Signed Attestation (Ed25519)
            </span>
            <h2 className="font-editorial text-[32px] leading-tight text-[#141416]">
              Portofolio Terverifikasi ({proofs.length})
            </h2>
          </div>
        </div>

        {proofs.length === 0 ? (
          <div className="neu-surface rounded-[28px] p-10 text-center space-y-2">
            <BadgeCheck className="w-8 h-8 text-[#78716C] mx-auto" />
            <p className="font-semibold text-[#141416]">
              Belum ada bukti penyelesaian portofolio.
            </p>
            <p className="text-[13px] text-[#52525B]">
              Setiap pesanan jasa atau proyek yang di-ACC klien otomatis menerbitkan bukti
              bertanda tangan digital <strong>Ed25519</strong> di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {proofs.map((proof) => {
              const title =
                proof.order.service?.title ||
                proof.order.project?.title ||
                `Pesanan #${proof.orderId.slice(0, 8)}`;
              return (
                <article
                  key={proof.id}
                  className="neu-surface rounded-3xl p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[11px] font-semibold text-[#141416]">
                        {proof.order.orderType}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          proof.signingKey.isRevoked
                            ? 'bg-[#FEE2E2] text-[#E05A47]'
                            : 'bg-[#E6F7F1] text-[#0F9D6E]'
                        }`}
                      >
                        {proof.signingKey.isRevoked ? 'Kunci Dicabut' : 'Tertanda Ed25519'}
                      </span>
                    </div>

                    <h3 className="font-bold text-[16px] text-[#141416]">{title}</h3>
                    <p className="text-[13px] font-semibold text-[#141416] tabular-nums">
                      Nilai: {formatIdr(proof.order.amountIdr)}
                    </p>
                    <p className="font-mono text-[11px] text-[#52525B] break-all">
                      SHA-256: {proof.deliverableSha256}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#141416]/8 flex items-center justify-between gap-2">
                    <span className="text-[11.5px] text-[#78716C]">
                      {new Date(proof.signedAt).toLocaleDateString('id-ID')}
                    </span>
                    <PortfolioVerifyModal
                      proofId={proof.id}
                      title={title}
                      deliverableSha256={proof.deliverableSha256}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export const instant = false;
