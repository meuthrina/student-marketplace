import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth/guards';
import { CreateProjectForm } from '@/components/features/client/CreateProjectForm';

export const metadata: Metadata = {
  title: 'Posting Proyek Baru | Studance',
  description:
    'Publikasikan kebutuhan proyek (Terbuka Umum atau Internal Kampus) beserta deposit Proteksi Dana.',
};


export default async function PostingProyekPage() {
  try {
    await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+terlebih+dahulu+untuk+memposting+proyek.');
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
          Papan Proyek &amp; Proteksi Dana
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416] mt-0.5">
          Posting Proyek Baru
        </h1>
        <p className="text-[14px] text-[#52525B] mt-1">
          Anggaran proyek akan ditahan sementara di buku besar <strong>Proteksi Dana</strong> dan
          dapat dikembalikan penuh bila proyek dibatalkan sebelum memilih pelamar.
        </p>
      </div>

      <CreateProjectForm />
    </div>
  );
}

export const instant = false;
