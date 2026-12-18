import { prisma } from "@/lib/prisma";
import type { Pengguna } from "@/lib/otorisasi";

export const A: Pengguna = { id: "uji-a", peran: "PENGGUNA" };
export const B: Pengguna = { id: "uji-b", peran: "PENGGUNA" };
export const MHS: Pengguna = { id: "uji-mhs", peran: "MAHASISWA" };
export const ADMIN: Pengguna = { id: "uji-admin", peran: "ADMIN" };

export async function buatDataUji() {
  if (!process.env.DATABASE_URL?.includes("studance_test")) {
    throw new Error("Bahaya: bukan studance_test!");
  }

  await prisma.bid.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany({
    where: {
      email: {
        endsWith: "@contoh.test",
      },
    },
  });

  await prisma.user.createMany({
    data: [
      {
        id: A.id,
        name: "Pengguna Uji A",
        email: "uji-a@contoh.test",
        role: A.peran,
      },
      {
        id: B.id,
        name: "Pengguna Uji B",
        email: "uji-b@contoh.test",
        role: B.peran,
      },
      {
        id: MHS.id,
        name: "Mahasiswa Uji",
        email: "uji-mhs@contoh.test",
        role: MHS.peran,
      },
      {
        id: ADMIN.id,
        name: "Admin Uji",
        email: "uji-admin@contoh.test",
        role: ADMIN.peran,
      },
    ],
  });

  return prisma.project.create({
    data: {
      title: "Proyek Uji Kontrol Akses",
      category: "Web Development",
      description:
        "Proyek sintetis milik Pengguna A untuk pengujian otorisasi dan IDOR.",
      budget: 2500000,
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      isCampusOnly: false,
      campusName: null,
      skills: "Next.js, TypeScript",
      status: "OPEN",
      pemilikId: A.id,
    },
  });
}
