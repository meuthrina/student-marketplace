'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Send } from 'lucide-react';
import { useRole } from '@/contexts/RoleContext';

interface ChatMessage {
  sender: 'partner' | 'me';
  text: string;
  time: string;
}

interface ConversationThread {
  id: string;
  partnerName: string;
  partnerCampus: string;
  context: string;
  unread: boolean;
  messages: ChatMessage[];
}

const INITIAL_CONVERSATIONS: ConversationThread[] = [
  {
    id: 'chat-1',
    partnerName: 'Alya Putri Rahmawati',
    partnerCampus: 'Universitas Pertamina',
    context: 'Jasa: Desain Slide Pitch Deck Lomba',
    unread: true,
    messages: [
      {
        sender: 'partner',
        text: 'Halo! Terima kasih sudah menghubungi. Boleh kirimkan outline materinya dulu agar kita cek scope-nya?',
        time: '10:15',
      },
      {
        sender: 'me',
        text: 'Halo Alya, siap! Total ada 12 slide dan deadline hari Kamis ya.',
        time: '10:18',
      },
    ],
  },
  {
    id: 'chat-2',
    partnerName: 'Anisa Salsabila',
    partnerCampus: 'UI · Psikologi',
    context: 'Pesanan #ORD-2026-881',
    unread: false,
    messages: [
      {
        sender: 'partner',
        text: 'Halo kak, 30 responden valid sudah lengkap ya. Silakan dicek di Order Workspace.',
        time: 'Kemarin',
      },
    ],
  },
];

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
 * ChatPage (/chat) — Ruang Diskusi Pesan Berbasis Form Statis (2-Pane Tanpa WebSocket)
 */
export default function ChatPage() {
  const { isAuthenticated } = useRole();
  const [conversations, setConversations] = useState<ConversationThread[]>(
    INITIAL_CONVERSATIONS
  );
  const [activeChatId, setActiveChatId] = useState('chat-1');
  const [draft, setDraft] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <p className="font-editorial text-[34px] text-[#141416]">
          Masuk untuk membuka Ruang Diskusi
        </p>
        <Link
          href="/masuk?notice=Silakan+masuk+untuk+membuka+Ruang+Diskusi."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Masuk
        </Link>
      </div>
    );
  }

  const active =
    conversations.find((c) => c.id === activeChatId) || conversations[0];

  const handleSelectThread = (id: string) => {
    setActiveChatId(id);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread: false } : c))
    );
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    const msg = draft.trim();
    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? {
              ...c,
              unread: false,
              messages: [
                ...c.messages,
                { sender: 'me', text: msg, time: 'Baru saja' },
              ],
            }
          : c
      )
    );
    setDraft('');
  };

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20">
      <h1 className="font-editorial text-[38px] mb-5 text-[#141416]">
        Ruang Diskusi &amp; Pesan Scope
      </h1>

      <div className="neu-surface rounded-[28px] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
        {/* Left Thread List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#141416]/10 p-3 space-y-1.5 bg-[#F7F6F2]/60">
          {conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleSelectThread(c.id)}
              className={`w-full text-left p-3.5 rounded-2xl transition-all flex items-start gap-3 ${
                c.id === active?.id ? 'bg-white shadow-sm' : 'hover:bg-white/60'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center text-[12px] font-bold shrink-0">
                {getInitials(c.partnerName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13.5px] font-semibold text-[#141416] truncate">
                    {c.partnerName}
                  </p>
                  {c.unread && (
                    <span className="w-2 h-2 rounded-full bg-[#E05A47] shrink-0" />
                  )}
                </div>
                <p className="text-[11.5px] text-[#78716C] truncate">
                  {c.partnerCampus}
                </p>
                <p className="text-[12px] text-[#52525B] truncate mt-0.5">
                  {c.context}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Right Conversation Window */}
        <div className="md:col-span-8 flex flex-col justify-between bg-white">
          <div className="p-4 border-b border-[#141416]/8 flex items-center justify-between">
            <div>
              <p className="font-semibold text-[14.5px] text-[#141416]">
                {active?.partnerName}
              </p>
              <p className="text-[12px] text-[#0F9D6E]">{active?.context}</p>
            </div>
            <span className="text-[11px] px-3 py-1 rounded-full bg-[#E6F7F1] text-[#0F9D6E] font-semibold">
              Escrow Safe Thread
            </span>
          </div>

          <div className="p-4 space-y-3 flex-1 overflow-y-auto max-h-[340px]">
            <div className="p-3 rounded-xl bg-[#FEF3C7]/70 text-[#92400E] text-[12px]">
              Demi keamanan Escrow Protection, hindari transfer langsung di luar
              sistem Studance.
            </div>
            {active?.messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.sender === 'me' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-[13.5px] ${
                    m.sender === 'me'
                      ? 'bg-[#141416] text-[#F7F6F2]'
                      : 'bg-[#EFECE6] text-[#141416]'
                  }`}
                >
                  <p>{m.text}</p>
                  <span className="text-[10px] opacity-60 block mt-1 text-right">
                    {m.time}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="p-3.5 border-t border-[#141416]/8 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Tulis pesan diskusi"
              placeholder="Tulis pesan..."
              className="flex-1 neu-inset rounded-full px-4 py-2.5 text-[13.5px] text-[#141416] outline-none"
            />
            <button
              type="submit"
              aria-label="Kirim pesan"
              className="w-10 h-10 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center hover:bg-[#27272A]"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
