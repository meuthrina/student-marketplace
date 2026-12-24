import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';

export const PostProjectHeaderButton: React.FC = () => {
  return (
    <Link
      href="/posting-proyek"
      className="px-5 py-2.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
    >
      <Plus className="w-4 h-4" />
      <span>Posting Proyek</span>
    </Link>
  );
};

export default PostProjectHeaderButton;
