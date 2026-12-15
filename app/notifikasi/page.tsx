'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useRole } from '@/contexts/RoleContext';

export default function NotifikasiPage() {
  const router = useRouter();
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRole();

  return (
    <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-editorial text-[40px] text-[#141416]">Notifikasi</h1>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="text-[13px] font-semibold text-[#0F9D6E] hover:underline"
        >
          Tandai Semua Dibaca
        </button>
      </div>

      <div className="neu-surface rounded-[26px] divide-y divide-[#141416]/8 overflow-hidden">
        {notifications.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => {
              markNotificationRead(n.id);
              router.push(n.route || '/beranda');
            }}
            className={`w-full text-left p-5 hover:bg-white transition-colors flex items-start gap-3 ${
              !n.read ? 'bg-white/70' : ''
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                !n.read ? 'bg-[#0F9D6E]' : 'bg-[#D6D0C4]'
              }`}
            />
            <div>
              <p className="text-[14.5px] font-semibold text-[#141416]">
                {n.title}
              </p>
              <p className="text-[13.5px] text-[#52525B] mt-0.5">{n.desc}</p>
              <span className="text-[11.5px] text-[#78716C] mt-1 block">
                {n.category} · {n.time}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
