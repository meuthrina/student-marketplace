import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { requireSession } from '@/lib/auth/guards';
import { getChatThreadMessages, listMyChatThreads } from '@/lib/dal/chat';
import { ChatWorkspace } from '@/components/features/chat/ChatWorkspace';

export const metadata: Metadata = {
  title: 'Inbox Diskusi | Studance',
};


export default async function ChatPage({
  searchParams,
}: {
  searchParams?: Promise<{ threadId?: string }>;
}) {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect('/masuk?notice=Silakan+masuk+untuk+mengakses+inbox+diskusi.');
  }

  const sp = searchParams ? await searchParams : {};
  const threadsRaw = await listMyChatThreads();

  const threads = threadsRaw.map((t) => {
    const isClient = t.clientId === session.userId;
    const counterparty = isClient ? t.provider : t.client;
    return {
      id: t.id,
      title: t.service?.title || t.project?.title || 'Diskusi Pesanan',
      counterpartyName: counterparty.name,
      counterpartySubtitle: isClient ? t.provider.campusName : 'Klien',
      lastMessagePreview: t.messages[0]?.body ?? null,
      lastMessageAt: t.lastMessageAt.toISOString(),
    };
  });

  const initialThreadId =
    sp.threadId && threads.some((t) => t.id === sp.threadId)
      ? sp.threadId
      : threads[0]?.id ?? null;

  let initialMessages: Array<{
    id: string;
    senderId: string;
    senderName: string;
    body: string;
    attachmentFileId: string | null;
    createdAt: string;
  }> = [];
  let initialRequestScopeText: string | null = null;

  if (initialThreadId) {
    try {
      const detail = await getChatThreadMessages(initialThreadId);
      initialMessages = detail.messages.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        senderName: m.sender.name,
        body: m.body,
        attachmentFileId: m.attachmentFileId,
        createdAt: m.createdAt.toISOString(),
      }));
      initialRequestScopeText = detail.requestScopeText;
    } catch {
      initialMessages = [];
    }
  }

  return (
    <ChatWorkspace
      currentUserId={session.userId}
      threads={threads}
      initialThreadId={initialThreadId}
      initialMessages={initialMessages}
      initialRequestScopeText={initialRequestScopeText}
    />
  );
}

export const instant = false;
