import React from 'react';
import { Bid } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { BidCardActions } from './BidCardActions';

export interface ProjectBidsPanelProps {
  bids: Bid[];
  projectId?: string;
}

export const ProjectBidsPanel: React.FC<ProjectBidsPanelProps> = ({
  bids,
  projectId,
}) => {
  return (
    <section className="neu-surface rounded-[26px] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#141416]/8">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F9D6E]">
            Daftar Proposal Masuk
          </span>
          <h2 className="font-editorial text-[26px] text-[#141416]">
            Penawaran Mahasiswa ({bids.length})
          </h2>
        </div>
        <span className="text-[11.5px] px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] font-semibold">
          Escrow Ready
        </span>
      </div>

      {bids.length === 0 ? (
        <div className="neu-inset rounded-2xl p-6 text-center text-[13.5px] text-[#52525B]">
          Belum ada proposal penawaran pada proyek ini.
        </div>
      ) : (
        <div className="space-y-3.5">
          {bids.map((bid) => (
            <div
              key={bid.id}
              className="p-5 rounded-2xl bg-white border border-[#141416]/8 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={bid.studentAvatar}
                    alt={bid.studentName}
                    size="md"
                    tone="emerald"
                    verified={bid.isVerifiedStudent}
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-[14.5px] text-[#141416]">
                        {bid.studentName}
                      </h3>
                      {bid.isVerifiedStudent && <VerifiedBadge size="sm" />}
                    </div>
                    <p className="text-[12px] text-[#78716C]">
                      {bid.campusName}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <p className="text-[17px] font-bold text-[#141416] tabular-nums">
                    Rp {bid.bidAmount.toLocaleString('id-ID')}
                  </p>
                  <p className="text-[12px] text-[#78716C]">
                    Estimasi {bid.estimatedDays} hari
                  </p>
                </div>
              </div>

              <p className="text-[13.5px] text-[#52525B] leading-relaxed bg-[#F7F6F2] p-3.5 rounded-xl">
                {bid.proposalMessage}
              </p>

              {bid.attachmentUrl && (
                <a
                  href={bid.attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-[12px] font-semibold text-[#0F9D6E] hover:underline"
                >
                  Lampiran Portofolio: {bid.attachmentUrl}
                </a>
              )}

              <BidCardActions
                bid={bid}
                projectId={bid.projectId || projectId || ''}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default ProjectBidsPanel;
