'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  MessageSquare,
  Send,
  Paperclip,
  AlertCircle,
} from 'lucide-react';
import {
  loadThreadMessagesAction,
  sendChatMessageAction,
} from '@/app/chat/actions';

export interface ChatThreadSummary {
  id: string;
  title: string;
  counterpartyName: string;
  counterpartySubtitle: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string;
}

export interface ChatMessageView {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  attachmentFileId: string | null;
  createdAt: string;
}

export interface ChatWorkspaceProps {
  currentUserId: string;
  threads: ChatThreadSummary[];
  initialThreadId: string | null;
  initialMessages: ChatMessageView[];
  initialRequestScopeText: string | null;
}

/**
 * ChatWorkspace — Inbox Diskusi 2-Panel (Persisten DB via Server Actions, tanpa WebSocket).
 */
export function ChatWorkspace({
  currentUserId,
  threads,
  initialThreadId,
  initialMessages,
  initialRequestScopeText,
}: ChatWorkspaceProps) {
  const router = useRouter();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(initialThreadId);
  const [messages, setMessages] = useState<ChatMessageView[]>(initialMessages);
  const [scopeText, setScopeText] = useState<string | null>(initialRequestScopeText);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [isLoadingThread, startLoadTransition] = useTransition();
  const [isSending, startSendTransition] = useTransition();

  const selectedThread = threads.find((t) => t.id === selectedThreadId) ?? null;

  const handleSelectThread = (threadId: string) => {
    setError('');
    setSelectedThreadId(threadId);
    router.replace(`/chat?threadId=${encodeURIComponent(threadId)}`, { scroll: false });

    startLoadTransition(async () => {
      try {
        const res = await loadThreadMessagesAction(threadId);
        setMessages(res.messages);
        setScopeText(res.requestScopeText);
      } catch {
        setError('Gagal memuat isi percakapan utas ini.');
      }
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThreadId) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setError('');
    startSendTransition(async () => {
      const res = await sendChatMessageAction({
        threadId: selectedThreadId,
        body: trimmed,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <div>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F9D6E]">
          Komunikasi &amp; Negosiasi Pra-Checkout
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[46px] leading-tight text-[#141416]">
          Inbox Diskusi
        </h1>
      </div>

      {threads.length === 0 ? (
        <div className="neu-surface rounded-[28px] p-10 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-[#78716C] mx-auto" />
          <p className="font-semibold text-[#141416]">Belum ada utas diskusi.</p>
          <p className="text-[13.5px] text-[#52525B]">
            Kirim <strong>Request Scope</strong> dari halaman detail jasa untuk memulai diskusi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Panel Kiri: Daftar Utas */}
          <aside
            aria-label="Daftar Utas Diskusi"
            className="neu-surface rounded-[28px] p-4 space-y-2 h-fit max-h-[640px] overflow-y-auto"
          >
            {threads.map((thread) => {
              const active = thread.id === selectedThreadId;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleSelectThread(thread.id)}
                  className={`w-full text-left p-3.5 rounded-2xl transition-colors space-y-1 ${
                    active
                      ? 'bg-[#141416] text-[#F7F6F2]'
                      : 'hover:bg-[#EFECE6] text-[#141416]'
                  }`}
                >
                  <p className="text-[13.5px] font-bold truncate">{thread.counterpartyName}</p>
                  <p
                    className={`text-[12px] truncate ${
                      active ? 'text-white/80' : 'text-[#52525B]'
                    }`}
                  >
                    {thread.title}
                  </p>
                  {thread.lastMessagePreview && (
                    <p
                      className={`text-[11.5px] truncate ${
                        active ? 'text-white/65' : 'text-[#78716C]'
                      }`}
                    >
                      {thread.lastMessagePreview}
                    </p>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Panel Kanan: Percakapan & Form Kirim */}
          <section className="lg:col-span-2 neu-surface rounded-[28px] p-5 sm:p-6 flex flex-col min-h-[480px] max-h-[680px]">
            {selectedThread ? (
              <>
                <div className="pb-3 border-b border-[#141416]/8">
                  <p className="font-bold text-[15.5px] text-[#141416]">
                    {selectedThread.counterpartyName}
                  </p>
                  <p className="text-[12px] text-[#52525B]">
                    {selectedThread.title}
                    {selectedThread.counterpartySubtitle
                      ? ` · ${selectedThread.counterpartySubtitle}`
                      : ''}
                  </p>
                </div>

                {scopeText && (
                  <div className="my-3 p-3 rounded-2xl bg-[#F7F6F2] border border-[#141416]/8 text-[12.5px] text-[#52525B]">
                    <strong className="text-[#141416] block mb-0.5">
                      Request Scope Awal:
                    </strong>
                    <span className="whitespace-pre-line">{scopeText}</span>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="my-2 p-3 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px] font-medium flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1">
                  {isLoadingThread ? (
                    <p className="text-[13px] text-[#78716C] text-center py-8">
                      Memuat pesan...
                    </p>
                  ) : messages.length === 0 ? (
                    <p className="text-[13px] text-[#78716C] text-center py-8">
                      Belum ada pesan di utas ini.
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === currentUserId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-2.5 space-y-1 ${
                              isMine
                                ? 'bg-[#141416] text-[#F7F6F2]'
                                : 'bg-[#EFECE6] text-[#141416]'
                            }`}
                          >
                            <p className="text-[11px] font-semibold opacity-75">
                              {isMine ? 'Kamu' : msg.senderName}
                            </p>
                            <p className="text-[13.5px] whitespace-pre-line leading-relaxed">
                              {msg.body}
                            </p>
                            {msg.attachmentFileId && (
                              <a
                                href={`/api/v1/berkas/${msg.attachmentFileId}`}
                                target="_blank"
                                rel="noreferrer"
                                className={`inline-flex items-center gap-1 text-[11.5px] font-semibold underline pt-1 ${
                                  isMine ? 'text-[#A7F3D0]' : 'text-[#2563EB]'
                                }`}
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                                Unduh Lampiran
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="pt-3 border-t border-[#141416]/8 flex items-end gap-2"
                >
                  <div className="flex-1">
                    <label htmlFor="chat-body" className="sr-only">
                      Tulis pesan
                    </label>
                    <textarea
                      id="chat-body"
                      rows={2}
                      maxLength={4000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Tulis pesan diskusi atau klarifikasi scope..."
                      className="w-full neu-inset rounded-2xl px-4 py-2.5 text-[13.5px] text-[#141416] outline-none resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSending || !draft.trim()}
                    aria-label="Kirim pesan"
                    className="h-11 px-5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Kirim</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[13.5px] text-[#52525B]">
                Pilih salah satu utas diskusi di panel kiri.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default ChatWorkspace;
