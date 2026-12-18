import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Pengguna, Peran } from "@/lib/otorisasi";

function petakanPeran(role: unknown): Peran {
  if (role === "ADMIN") return "ADMIN";
  if (role === "MAHASISWA") return "MAHASISWA";
  return "PENGGUNA";
}

export const ambilSesi = cache(async (): Promise<Pengguna | null> => {
  const sesi = await auth.api.getSession({
    headers: await headers(),
  });

  if (!sesi?.user?.id) {
    return null;
  }

  return {
    id: sesi.user.id,
    peran: petakanPeran((sesi.user as { role?: unknown }).role),
  };
});

export async function sesiWajib(): Promise<Pengguna> {
  const p = await ambilSesi();
  if (!p) {
    redirect("/masuk");
  }
  return p;
}
