'use client';

import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';

export const PostProjectHeaderButton: React.FC = () => {
  const { isAuthenticated } = useRole();

  const targetHref = isAuthenticated
    ? '/posting-proyek'
    : '/masuk?notice=' +
      encodeURIComponent(
        'Silakan masuk terlebih dahulu untuk memposting proyek baru.'
      );

  return (
    <Link
      href={targetHref}
      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold shadow-md hover:bg-[#27272A] transition-all self-start sm:self-auto shrink-0"
    >
      <Plus className="w-4 h-4" />
      <span>Posting Proyek</span>
    </Link>
  );
};

export default PostProjectHeaderButton;
