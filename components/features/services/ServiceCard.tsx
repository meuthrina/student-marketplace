import React from 'react';
import Link from 'next/link';
import { Star, Clock, BadgeCheck } from 'lucide-react';
import { ServiceOffering } from '@/types';
import { ServiceThumbnail } from './ServiceFolioPreview';

interface ServiceCardProps {
  service: ServiceOffering;
}

function formatIDR(amount: number): string {
  return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
}

function getInitials(name = ''): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST'
  );
}

/**
 * ServiceCard Component — Universal Cross-Major Service Card (Warm Soft-Neumorphism)
 *
 * Menampilkan thumbnail tema hangat + bola 3D, badge cakupan & status sibuk,
 * judul, deskripsi ringkas, rating + durasi, identitas mahasiswa + prodi/kampus,
 * serta harga penuh Rupiah (`tabular-nums`).
 */
export const ServiceCard: React.FC<ServiceCardProps> = ({ service }) => {
  const isBusy = service.academicStatus === 'sibuk';
  const durationText =
    service.durationLabel || `${service.durationDays} hari`;
  const scopeText = service.scopeLabel || 'Terbuka Umum';

  return (
    <Link
      href={`/cari-jasa/${service.id}`}
      className="neu-card rounded-[26px] p-4 flex flex-col justify-between gap-4 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141416]"
    >
      <div>
        <div className="relative">
          <ServiceThumbnail
            theme={service.visualTheme || 'emerald'}
            category={service.category}
          />
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-semibold text-[#141416] shadow-sm">
            {scopeText}
          </span>
          {isBusy && (
            <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#E05A47] text-[10.5px] font-semibold">
              🔴 Sibuk Kuliah
            </span>
          )}
        </div>

        <div className="mt-4 px-1">
          <h3 className="text-[16px] font-semibold leading-snug tracking-[-0.02em] text-[#141416] group-hover:text-[#E05A47] transition-colors line-clamp-2">
            {service.title}
          </h3>
          <p className="text-[13px] text-[#52525B] mt-1.5 line-clamp-2 leading-relaxed">
            {service.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#78716C]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#141416] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
              {(service.rating || 4.9).toFixed(1)}
              <span className="font-normal text-[#78716C]">
                ({service.reviewCount || 12})
              </span>
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {durationText}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-3.5 border-t border-[#141416]/8 px-1 space-y-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#E6F7F1] text-[#0F9D6E] flex items-center justify-center text-[11.5px] font-bold shrink-0">
            {getInitials(service.studentName)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[13px] font-semibold text-[#141416] truncate">
                {service.studentName}
              </span>
              {service.isVerifiedStudent && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D6E] shrink-0" />
              )}
            </div>
            <span className="text-[11.5px] text-[#78716C] block truncate">
              {service.major ? `${service.major} • ` : ''}
              {service.campusName}
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between pt-2 border-t border-[#141416]/6">
          <div>
            <span className="text-[10.5px] text-[#78716C] block">
              Mulai dari
            </span>
            <span className="text-[15.5px] font-bold text-[#141416] tabular-nums">
              {formatIDR(service.price)}
            </span>
          </div>
          <span className="text-[12.5px] font-semibold text-[#141416] group-hover:translate-x-0.5 transition-transform">
            Lihat detail →
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ServiceCard;
