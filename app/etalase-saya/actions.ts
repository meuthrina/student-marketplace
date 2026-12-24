'use server';

import { revalidatePath } from 'next/cache';
import { toggleAvailability } from '@/lib/dal/jasa';

export async function toggleAvailabilityAction(nextAvailable: boolean) {
  const result = await toggleAvailability(nextAvailable);
  revalidatePath('/etalase-saya');
  revalidatePath('/cari-jasa');
  revalidatePath('/');
  return result;
}
