/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk fitur Perpesanan (Chat):
 * mengambil daftar ruang obrolan pengguna aktif, membaca isi percakapan dengan
 * proteksi hak akses (Anti-IDOR), serta mengirim pesan baru sekaligus memperbarui
 * waktu aktivitas terakhir utas secara atomik.
 */

// Memastikan seluruh kueri percakapan dan pengecekan sesi hanya berjalan di sisi server
import 'server-only';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth/guards';
import { sendMessageSchema, type SendMessageInput } from '@/lib/validations/chat';
import { DalError } from './errors';

// Mengambil daftar seluruh ruang obrolan (inbox) milik pengguna aktif, diurutkan dari pesan terbaru
export async function listMyChatThreads(requestHeaders?: Headers) {
  const session = await requireSession(requestHeaders);

  return db.chatThread.findMany({
    where: {
      OR: [
        { clientId: session.userId },
        { providerId: session.userId },
      ],
    },
    orderBy: { lastMessageAt: 'desc' },
    include: {
      client: { select: { id: true, name: true } },
      provider: { select: { id: true, name: true, campusName: true } },
      service: { select: { id: true, title: true } },
      project: { select: { id: true, title: true } },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1, // Ambil 1 pesan terakhir sebagai pratinjau di daftar inbox
      },
    },
  });
}

// Mengambil seluruh riwayat pesan di dalam satu utas diskusi (hanya untuk anggota utas atau Admin)
export async function getChatThreadMessages(
  threadId: string,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);

  const thread = await db.chatThread.findUnique({
    where: { id: threadId },
    include: {
      client: { select: { id: true, name: true } },
      provider: { select: { id: true, name: true, campusName: true } },
      messages: {
        orderBy: { createdAt: 'asc' }, // Urutkan kronologis dari pesan terlama ke terbaru
        include: {
          sender: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!thread) {
    throw new DalError(404, 'THREAD_NOT_FOUND', 'Utas diskusi tidak ditemukan.');
  }

  // Cek hak akses (Anti-IDOR): hanya klien, penyedia jasa terkait, atau Admin (untuk mediasi) yang diizinkan
  const isMember =
    thread.clientId === session.userId ||
    thread.providerId === session.userId ||
    session.role === 'ADMIN';

  if (!isMember) {
    throw new DalError(403, 'FORBIDDEN', 'Anda tidak memiliki akses ke utas diskusi ini.');
  }

  return thread;
}

// Mengirim pesan baru ke dalam utas diskusi dan memperbarui timestamp lastMessageAt secara atomik
export async function sendChatMessage(
  rawInput: SendMessageInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = sendMessageSchema.parse(rawInput);

  const thread = await db.chatThread.findUnique({
    where: { id: input.threadId },
    select: { id: true, clientId: true, providerId: true },
  });

  if (!thread) {
    throw new DalError(404, 'THREAD_NOT_FOUND', 'Utas diskusi tidak ditemukan.');
  }

  // Hanya klien atau penyedia jasa di dalam utas tersebut yang dapat mengirim pesan
  if (thread.clientId !== session.userId && thread.providerId !== session.userId) {
    throw new DalError(403, 'FORBIDDEN', 'Hanya anggota utas yang dapat mengirim pesan.');
  }

  // Simpan pesan baru dan perbarui waktu pesan terakhir utas dalam satu transaksi database
  return db.$transaction(async (tx) => {
    const message = await tx.chatMessage.create({
      data: {
        threadId: thread.id,
        senderId: session.userId,
        body: input.body,
        attachmentFileId: input.attachmentFileId ?? null,
      },
      include: {
        sender: { select: { id: true, name: true } },
      },
    });

    await tx.chatThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: message.createdAt },
    });

    return message;
  });
}
