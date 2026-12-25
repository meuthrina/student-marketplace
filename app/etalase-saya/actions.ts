'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { toggleAvailability } from '@/lib/dal/jasa';

export async function toggleAvailabilityAction(nextAvailable: boolean) {
  const result = await toggleAvailability(nextAvailable);
  try {
    revalidateTag('katalog-jasa', 'max');
  } catch {
    // Abaikan jika dipanggil di luar konteks request Next.js (mis. Vitest)
  }
  revalidatePath('/etalase-saya');
  revalidatePath('/cari-jasa');
  revalidatePath('/');
  return result;
}
