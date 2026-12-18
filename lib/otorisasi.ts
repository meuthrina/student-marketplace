export type Peran = "PENGGUNA" | "MAHASISWA" | "ADMIN";

export type Pengguna = {
  id: string;
  peran: Peran;
};

export const IZIN = {
  "project:buat": ["PENGGUNA", "MAHASISWA", "ADMIN"],
  "project:kelola-semua": ["ADMIN"],
  "jasa:kelola": ["MAHASISWA", "ADMIN"],
  "bid:buat": ["MAHASISWA", "ADMIN"],
  "pengguna:lihat": ["ADMIN"],
  "pengguna:ubah-peran": ["ADMIN"],
} as const satisfies Record<string, readonly Peran[]>;

export type Izin = keyof typeof IZIN;

export function boleh(p: Pengguna, izin: Izin): boolean {
  const diizinkan: readonly Peran[] = IZIN[izin];
  return diizinkan.includes(p.peran);
}

export function cakupanProyek(p: Pengguna): { pemilikId?: string } {
  if (boleh(p, "project:kelola-semua")) {
    return {};
  }
  return { pemilikId: p.id };
}
