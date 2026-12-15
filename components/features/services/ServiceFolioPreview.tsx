import React from 'react';
import { Sparkles } from 'lucide-react';

export type VisualTheme = 'emerald' | 'terracotta' | 'ochre' | 'cobalt';

export interface ServiceThumbnailProps {
  theme?: VisualTheme;
  category?: string;
  tall?: boolean;
}

const themeStyles: Record<VisualTheme, { bg: string; orb: string }> = {
  emerald: {
    bg: 'from-[#E6F7F1] via-[#F2F1EA] to-[#FEF3C7]',
    orb: 'orb-3d-emerald',
  },
  terracotta: {
    bg: 'from-[#FEE2E2] via-[#F5F2EB] to-[#EFECE6]',
    orb: 'orb-3d-terracotta',
  },
  ochre: {
    bg: 'from-[#FEF3C7] via-[#F7F3E8] to-[#FEE2E2]',
    orb: 'orb-3d-ochre',
  },
  cobalt: {
    bg: 'from-[#DBEAFE] via-[#F3F4F6] to-[#E6F7F1]',
    orb: 'orb-3d-emerald',
  },
};

/**
 * ServiceThumbnail (menggantikan mockup browser lama pada ServiceFolioPreview)
 *
 * Thumbnail universal lintas prodi dengan latar gradasi hangat dan bola 3D Studance Verified.
 */
export const ServiceThumbnail: React.FC<ServiceThumbnailProps> = ({
  theme = 'emerald',
  category = 'Jasa Mahasiswa',
  tall = false,
}) => {
  const s = themeStyles[theme] || themeStyles.emerald;

  return (
    <div
      className={`${
        tall ? 'h-56 sm:h-64' : 'h-36'
      } rounded-2xl bg-gradient-to-br ${s.bg} relative overflow-hidden flex items-center justify-center border border-[#141416]/5 select-none`}
    >
      <div className="absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-white/50 blur-xl" />
      <div className="relative z-10 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-sm">
        <div
          className={`w-10 h-10 ${s.orb} flex items-center justify-center text-white shrink-0`}
        >
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C] block">
            Studance Verified
          </span>
          <span className="text-[12.5px] font-semibold text-[#141416]">
            {category}
          </span>
        </div>
      </div>
    </div>
  );
};

export const ServiceFolioPreview = ServiceThumbnail;

export default ServiceThumbnail;
