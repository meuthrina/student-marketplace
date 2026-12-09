import "server-only";
import { z } from "zod";

const SkemaKurs = z.object({
  base: z.string(),
  date: z.string(),
  rates: z.object({ IDR: z.number().positive() }),
});

export type Kurs = {
  base: string;
  target: "IDR";
  kursIdr: number;
  tanggal: string;
};

/**
 * Mengambil kurs referensi USD ke IDR dari Frankfurter API melalui server.
 * Tidak pernah melempar galat; mengembalikan null jika layanan gagal, timeout, atau format berubah.
 */
export async function ambilKurs(): Promise<Kurs | null> {
  try {
    const url = new URL(
      process.env.KURS_API_URL ?? "https://api.frankfurter.dev/v1/latest"
    );
    url.searchParams.set("base", "USD");
    url.searchParams.set("symbols", "IDR");

    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) {
      console.error("kurs: status", res.status);
      return null;
    }

    const hasil = SkemaKurs.safeParse(await res.json());
    if (!hasil.success) {
      console.error("kurs: format respons berubah");
      return null;
    }

    return {
      base: hasil.data.base,
      target: "IDR",
      kursIdr: hasil.data.rates.IDR,
      tanggal: hasil.data.date,
    };
  } catch (e) {
    // TimeoutError (lebih dari 3 detik) atau galat jaringan/DNS (TypeError)
    console.error("kurs: gagal", (e as Error).name);
    return null;
  }
}
