import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { GraduationCap, ShieldCheck, Wallet, ArrowRight } from 'lucide-react';
import { requireSession } from '@/lib/auth/guards';

export const metadata: Metadata = {
  title: 'Buka Jasa Mahasiswa | Studance',
  description:
    'Aktifkan status Mahasiswa Terverifikasi (.ac.id / KTM) untuk memajang paket jasa di etalase Studance.',
};


export default async function BukaJasaPage() {
  let session = null;
  try {
    session = await requireSession();
  } catch {
    session = null;
  }

  if (session?.studentStatus === 'VERIFIED') {
    redirect('/etalase-saya');
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20 space-y-6">
      <div className="neu-surface rounded-[32px] p-8 sm:p-10 space-y-6">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-semibold">
          <GraduationCap className="w-4 h-4" />
          Eksklusif Mahasiswa Aktif Terverifikasi
        </span>

        <h1 className="font-editorial text-[38px] sm:text-[48px] leading-tight text-[#141416]">
          Monetisasi Keahlian Kuliahmu Sejak Sebelum Lulus
        </h1>

        <p className="text-[14.5px] text-[#52525B] leading-relaxed">
          Untuk menjaga kepercayaan klien dan mencegah penipuan, etalase jasa hanya dibuka bagi
          mahasiswa aktif yang lolos verifikasi email kampus <strong>.ac.id</strong> (OTP
          HMAC-SHA256) atau unggah <strong>foto KTM terenkripsi</strong>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-[#0F9D6E]" />
            <h2 className="font-semibold text-[14px] text-[#141416]">
              Sakelar Aktif / Sibuk
            </h2>
            <p className="text-[12.5px] text-[#52525B]">
              Nonaktifkan penerimaan pesanan sementara saat musim UTS/UAS agar jadwal kuliah tetap
              aman.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 space-y-1.5">
            <Wallet className="w-5 h-5 text-[#141416]" />
            <h2 className="font-semibold text-[14px] text-[#141416]">
              Proteksi Dana &amp; Portofolio Ed25519
            </h2>
            <p className="text-[12.5px] text-[#52525B]">
              Setiap pesanan yang di-ACC klien otomatis cair ke saldo aktif dan membentuk bukti
              portofolio kriptografis.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {session ? (
            <Link
              href="/verifikasi-mahasiswa"
              className="px-6 py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[14px] font-semibold inline-flex items-center gap-2"
            >
              <span>Mulai Verifikasi Mahasiswa</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/daftar"
                className="px-6 py-3.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[14px] font-semibold inline-flex items-center gap-2"
              >
                <span>Daftar &amp; Verifikasi</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/masuk"
                className="px-6 py-3.5 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[14px] font-semibold"
              >
                Sudah Punya Akun? Masuk
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export const instant = false;
