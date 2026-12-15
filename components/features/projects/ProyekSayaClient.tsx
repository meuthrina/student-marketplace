'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, Lock } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';
import { ProjectCard } from '@/components/features/projects/ProjectCard';
import { ClientProjectCardActions } from '@/components/features/client/ClientProjectCardActions';
import type { Project } from '@/types';

export interface SubmittedBidSummary {
  id: string;
  projectId: string;
  projectTitle: string;
  bidAmount: number;
  durationDays: number;
  status: string;
  receiptPreview: string;
}

export interface ProyekSayaClientProps {
  postedProjects: Project[];
  applications: SubmittedBidSummary[];
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

export const ProyekSayaClient: React.FC<ProyekSayaClientProps> = ({
  postedProjects,
  applications,
}) => {
  const { isAuthenticated } = useRole();
  const [tab, setTab] = useState<'posted' | 'applied'>('posted');

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <p className="font-editorial text-[34px] text-[#141416]">
          Masuk untuk melihat Proyek Saya
        </p>
        <Link
          href="/masuk?notice=Silakan+masuk+untuk+mengelola+Proyek+Saya."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#E05A47]">
            Manajemen Proyek &amp; Proposal Vault
          </span>
          <h1 className="font-editorial text-[40px] sm:text-[48px] leading-tight mt-1 text-[#141416]">
            Proyek Saya
          </h1>
        </div>
        <Link
          href="/posting-proyek"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold hover:bg-[#27272A]"
        >
          <Plus className="w-4 h-4" /> Posting Proyek
        </Link>
      </div>

      <div className="neu-inset p-1.5 rounded-2xl inline-flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setTab('posted')}
          className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
            tab === 'posted'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Proyek yang Diposting ({postedProjects.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('applied')}
          className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
            tab === 'applied'
              ? 'bg-white text-[#141416] shadow-sm'
              : 'text-[#52525B]'
          }`}
        >
          Proyek yang Dilamar ({applications.length})
        </button>
      </div>

      {tab === 'posted' ? (
        postedProjects.length === 0 ? (
          <div className="neu-inset rounded-3xl p-10 text-center text-[#52525B]">
            Belum ada proyek yang diposting di basis data.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {postedProjects.map((p) => (
                <div key={p.id} className="space-y-2.5">
                  <ProjectCard project={p} />
                  <div className="neu-surface rounded-2xl px-4 py-2.5 flex items-center justify-end">
                    <ClientProjectCardActions
                      projectId={p.id}
                      currentStatus={p.status}
                      bidsCount={p.bidsCount || 0}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : applications.length === 0 ? (
        <div className="neu-inset rounded-3xl p-10 text-center text-[#52525B]">
          Belum ada proposal penawaran yang diajukan.
        </div>
      ) : (
        <div className="space-y-3.5">
          {applications.map((a) => (
            <div
              key={a.id}
              className="neu-card rounded-[24px] p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <Link
                  href={`/cari-proyek/${a.projectId}`}
                  className="font-semibold text-[15.5px] text-[#141416] hover:text-[#E05A47]"
                >
                  {a.projectTitle}
                </Link>
                <p className="text-[13px] text-[#52525B] mt-0.5">
                  Penawaran:{' '}
                  <strong className="tabular-nums text-[#141416]">
                    {formatIDR(a.bidAmount)}
                  </strong>{' '}
                  · Estimasi {a.durationDays} hari
                </p>
                <code className="text-[11.5px] text-[#0F9D6E] font-mono mt-1 inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> {a.receiptPreview}
                </code>
              </div>

              <span className="px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[12px] font-semibold">
                Disegel di Vault · {a.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProyekSayaClient;
