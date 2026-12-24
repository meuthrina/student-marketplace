'use server';

import { revalidatePath } from 'next/cache';
import { getChatThreadMessages, sendChatMessage } from '@/lib/dal/chat';

export async function loadThreadMessagesAction(threadId: string) {
  const thread = await getChatThreadMessages(threadId);
  return {
    id: thread.id,
    clientId: thread.clientId,
    providerId: thread.providerId,
    clientName: thread.client.name,
    providerName: thread.provider.name,
    providerCampus: thread.provider.campusName,
    requestScopeText: thread.requestScopeText,
    messages: thread.messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.name,
      body: m.body,
      attachmentFileId: m.attachmentFileId,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

export async function sendChatMessageAction(input: {
  threadId: string;
  body: string;
}) {
  try {
    const message = await sendChatMessage({
      threadId: input.threadId,
      body: input.body,
    });
    revalidatePath('/chat');
    return {
      ok: true as const,
      message: {
        id: message.id,
        senderId: message.senderId,
        senderName: message.sender.name,
        body: message.body,
        attachmentFileId: message.attachmentFileId,
        createdAt: message.createdAt.toISOString(),
      },
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : 'Gagal mengirim pesan. Silakan coba kembali.',
    };
  }
}
