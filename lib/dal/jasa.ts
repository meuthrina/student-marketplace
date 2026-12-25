/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk modul Katalog Jasa (Services):
 * menangani pencarian & detail jasa publik (dengan proyeksi select minimal untuk mencegah
 * over-fetching), pembuatan/pembaruan/penghapusan jasa dengan pengecekan otorisasi &
 * anti-IDOR, toggle status ketersediaan mahasiswa, serta pembuatan thread konsultasi
 * Request Scope sebelum transaksi pesanan dimulai.
 * Acuan: docs/arsitektur.md & docs/kebutuhan.md
 */

// Memastikan seluruh kueri database & pengecekan sesi hanya berjalan di sisi server
import 'server-only';
import { randomUUID } from 'node:crypto';
import { db } from '@/lib/db';
import { requireSession, requireVerifiedStudent } from '@/lib/auth/guards';
import type { Prisma } from '@/generated/prisma/client';
import {
  createServiceSchema,
  listServiceQuerySchema,
  requestScopeSchema,
  updateServiceSchema,
  type CreateServiceInput,
  type ListServiceQuery,
  type RequestScopeInput,
  type UpdateServiceInput,
} from '@/lib/validations/jasa';
import { DalError } from './errors';

// Mengubah judul jasa menjadi slug URL yang bersih + akhiran acak 6 karakter agar selalu unik
function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = randomUUID().slice(0, 6);
  return `${base || 'jasa'}-${suffix}`;
}

// Mengambil daftar layanan jasa berstatus ACTIVE untuk katalog publik lengkap dengan filter & paginasi
export async function listServices(rawQuery: Partial<ListServiceQuery> = {}) {
  const query = listServiceQuerySchema.parse(rawQuery);
  const { q, kategori, hargaMin, hargaMax, page, limit } = query;

  // Susun kondisi filter dinamis untuk Prisma berdasarkan query pencarian, kategori, dan rentang harga paket
  const where: Prisma.ServiceWhereInput = {
    status: 'ACTIVE',
    ...(kategori ? { category: { equals: kategori, mode: 'insensitive' } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(hargaMin !== undefined || hargaMax !== undefined
      ? {
          packages: {
            some: {
              priceIdr: {
                ...(hargaMin !== undefined ? { gte: hargaMin } : {}),
                ...(hargaMax !== undefined ? { lte: hargaMax } : {}),
              },
            },
          },
        }
      : {}),
  };

  // Jalankan kueri data (proyeksi select minimal tanpa over-fetching) dan hitung total item secara paralel
  const skip = (page - 1) * limit;
  const [items, totalItems] = await Promise.all([
    db.service.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        status: true,
        createdAt: true,
        provider: {
          select: {
            id: true,
            name: true,
            campusName: true,
            isAvailable: true,
          },
        },
        packages: {
          select: {
            priceIdr: true,
          },
          orderBy: { priceIdr: 'asc' },
          take: 1,
        },
      },
    }),
    db.service.count({ where }),
  ]);

  // Bentuk ulang hasil ke DTO ringkas (startingPriceIdr diambil dari paket termurah)
  const data = items.map((service) => ({
    id: service.id,
    title: service.title,
    slug: service.slug,
    category: service.category,
    status: service.status,
    startingPriceIdr: service.packages[0]?.priceIdr ?? 0,
    providerId: service.provider.id,
    providerName: service.provider.name,
    providerCampus: service.provider.campusName,
    providerAvailable: service.provider.isAvailable,
    createdAt: service.createdAt,
  }));

  return {
    data,
    meta: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  };
}

// Mengambil detail lengkap satu layanan jasa beserta daftar paket harga dan profil penyedia jasa
export async function getServiceById(serviceId: string) {
  const service = await db.service.findUnique({
    where: { id: serviceId },
    include: {
      provider: {
        select: {
          id: true,
          name: true,
          campusName: true,
          campusDomain: true,
          isAvailable: true,
          studentStatus: true,
          headline: true,
        },
      },
      packages: {
        orderBy: { priceIdr: 'asc' },
      },
    },
  });

  if (!service) {
    throw new DalError(404, 'SERVICE_NOT_FOUND', 'Layanan jasa tidak ditemukan.');
  }

  return {
    id: service.id,
    title: service.title,
    slug: service.slug,
    category: service.category,
    description: service.description,
    status: service.status,
    startingPriceIdr: service.packages[0]?.priceIdr ?? 0,
    providerId: service.provider.id,
    providerName: service.provider.name,
    providerCampus: service.provider.campusName,
    providerAvailable: service.provider.isAvailable,
    providerHeadline: service.provider.headline,
    packages: service.packages,
    createdAt: service.createdAt,
    updatedAt: service.updatedAt,
  };
}

// Membuat layanan jasa baru (khusus Mahasiswa Aktif Terverifikasi) beserta paket-paket harganya
export async function createService(
  rawInput: CreateServiceInput,
  requestHeaders?: Headers
) {
  const session = await requireVerifiedStudent(requestHeaders);
  const input = createServiceSchema.parse(rawInput);

  return db.service.create({
    data: {
      providerId: session.userId,
      title: input.title,
      slug: slugifyTitle(input.title),
      category: input.category,
      description: input.description,
      status: 'ACTIVE',
      packages: {
        create: input.packages.map((pkg) => ({
          tier: pkg.tier,
          name: pkg.name,
          description: pkg.description,
          priceIdr: pkg.priceIdr,
          deliveryDays: pkg.deliveryDays,
          maxRevisions: pkg.maxRevisions,
        })),
      },
    },
    include: {
      packages: { orderBy: { priceIdr: 'asc' } },
      provider: {
        select: { id: true, name: true, campusName: true, isAvailable: true },
      },
    },
  });
}

// Memperbarui informasi jasa & paket harga (hanya pemilik jasa atau ADMIN; ditolak jika status TAKEDOWN)
export async function updateService(
  serviceId: string,
  rawInput: UpdateServiceInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = updateServiceSchema.parse(rawInput);

  const existing = await db.service.findUnique({ where: { id: serviceId } });
  if (!existing) {
    throw new DalError(404, 'SERVICE_NOT_FOUND', 'Layanan jasa tidak ditemukan.');
  }
    // Cek kepemilikan (Anti-IDOR): hanya pemilik layanan atau Admin yang boleh mengubah
  if (existing.providerId !== session.userId && session.role !== 'ADMIN') {
    throw new DalError(403, 'FORBIDDEN', 'Anda tidak berhak mengubah layanan jasa ini.');
  }
  if (existing.status === 'TAKEDOWN' && session.role !== 'ADMIN') {
    throw new DalError(
      409,
      'SERVICE_TAKEDOWN',
      'Layanan jasa yang sedang diturunkan Admin tidak dapat diubah.'
    );
  }

  // Perbarui paket harga (upsert per tier) dan metadata jasa secara atomik dalam satu transaksi
  return db.$transaction(async (tx) => {
    if (input.packages) {
      for (const pkg of input.packages) {
        await tx.servicePackage.upsert({
          where: {
            serviceId_tier: {
              serviceId,
              tier: pkg.tier,
            },
          },
          update: {
            name: pkg.name,
            description: pkg.description,
            priceIdr: pkg.priceIdr,
            deliveryDays: pkg.deliveryDays,
            maxRevisions: pkg.maxRevisions,
          },
          create: {
            serviceId,
            tier: pkg.tier,
            name: pkg.name,
            description: pkg.description,
            priceIdr: pkg.priceIdr,
            deliveryDays: pkg.deliveryDays,
            maxRevisions: pkg.maxRevisions,
          },
        });
      }
    }

    return tx.service.update({
      where: { id: serviceId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
      include: {
        packages: { orderBy: { priceIdr: 'asc' } },
      },
    });
  });
}

// Menghapus layanan jasa (ditolak jika bukan pemilik/Admin atau masih ada pesanan yang berjalan)
export async function deleteService(serviceId: string, requestHeaders?: Headers) {
  const session = await requireSession(requestHeaders);
  const existing = await db.service.findUnique({
    where: { id: serviceId },
    include: {
      orders: {
        where: {
          status: {
            in: ['PAID_HELD', 'IN_PROGRESS', 'DELIVERED', 'REVISION_REQUESTED', 'DISPUTED'],
          },
        },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!existing) {
    throw new DalError(404, 'SERVICE_NOT_FOUND', 'Layanan jasa tidak ditemukan.');
  }
  if (existing.providerId !== session.userId && session.role !== 'ADMIN') {
    throw new DalError(403, 'FORBIDDEN', 'Anda tidak berhak menghapus layanan jasa ini.');
  }
  if (existing.orders.length > 0) {
    throw new DalError(
      409,
      'SERVICE_HAS_ACTIVE_ORDERS',
      'Layanan jasa tidak dapat dihapus karena masih memiliki pesanan aktif.'
    );
  }

  await db.service.delete({ where: { id: serviceId } });
}

// Mengubah status ketersediaan mahasiswa (tersedia menerima pesanan / sedang sibuk kuliah)
export async function toggleAvailability(isAvailable: boolean, requestHeaders?: Headers) {
  const session = await requireVerifiedStudent(requestHeaders);
  return db.user.update({
    where: { id: session.userId },
    data: { isAvailable: Boolean(isAvailable) },
    select: { id: true, isAvailable: true },
  });
}

// Membuat atau memperbarui ruang obrolan (ChatThread) untuk konsultasi Request Scope dari klien ke penyedia jasa
export async function createRequestScope(
  serviceId: string,
  rawInput: RequestScopeInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = requestScopeSchema.parse(rawInput);

  const service = await db.service.findUnique({
    where: { id: serviceId },
    select: { id: true, providerId: true, status: true },
  });

  if (!service || service.status !== 'ACTIVE') {
    throw new DalError(404, 'SERVICE_NOT_FOUND', 'Layanan jasa aktif tidak ditemukan.');
  }
  // Cegah pengguna mengirim permintaan pesanan ke jasa miliknya sendiri
  if (service.providerId === session.userId) {
    throw new DalError(
      409,
      'SELF_REQUEST_FORBIDDEN',
      'Anda tidak dapat mengirim Request Scope ke jasa milik sendiri.'
    );
  }

  // Validasi bahwa paket layanan yang dipilih benar-benar milik jasa tersebut
  if (input.servicePackageId) {
    const pkg = await db.servicePackage.findFirst({
      where: { id: input.servicePackageId, serviceId },
      select: { id: true },
    });
    if (!pkg) {
      throw new DalError(404, 'PACKAGE_NOT_FOUND', 'Paket layanan referensi tidak ditemukan.');
    }
  }

  // Cek apakah klien dan penyedia jasa sudah pernah memiliki thread obrolan untuk jasa ini
  const existingThread = await db.chatThread.findFirst({
    where: {
      clientId: session.userId,
      providerId: service.providerId,
      serviceId,
    },
    orderBy: { createdAt: 'desc' },
  });

  // Buat/perbarui thread dan sisipkan teks Request Scope sebagai pesan chat secara atomik
  const result = await db.$transaction(async (tx) => {
    const thread =
      existingThread ??
      (await tx.chatThread.create({
        data: {
          clientId: session.userId,
          providerId: service.providerId,
          serviceId,
          requestScopeText: input.requestScopeText,
          lastMessageAt: new Date(),
        },
      }));

    if (existingThread) {
      await tx.chatThread.update({
        where: { id: thread.id },
        data: {
          requestScopeText: input.requestScopeText,
          lastMessageAt: new Date(),
        },
      });
    }

    await tx.chatMessage.create({
      data: {
        threadId: thread.id,
        senderId: session.userId,
        body: input.requestScopeText,
      },
    });

    return thread;
  });

  return {
    threadId: result.id,
    serviceId,
    createdAt: result.createdAt,
  };
}
