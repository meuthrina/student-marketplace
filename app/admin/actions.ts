'use server';

import { revalidatePath } from 'next/cache';
import {
  resolveDisputeTicket,
  reviewKtmVerification,
  takedownListing,
} from '@/lib/dal/admin';

export async function reviewKtmAction(input: {
  verificationId: string;
  decision: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
}) {
  try {
    const updated = await reviewKtmVerification(input);
    revalidatePath('/admin');
    return { ok: true as const, data: updated };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : 'Gagal memproses validasi KTM.',
    };
  }
}

export async function resolveDisputeAction(input: {
  disputeId: string;
  decision: 'RESOLVED_RELEASE_PROVIDER' | 'RESOLVED_REFUND_CLIENT';
  resolutionNote: string;
}) {
  try {
    const updated = await resolveDisputeTicket(input);
    revalidatePath('/admin');
    revalidatePath('/pesanan');
    revalidatePath('/dompet');
    return { ok: true as const, data: updated };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : 'Gagal memutuskan sengketa.',
    };
  }
}

export async function takedownListingAction(input: {
  listingType: 'SERVICE' | 'PROJECT';
  listingId: string;
  reason: string;
}) {
  try {
    const updated = await takedownListing(input);
    revalidatePath('/admin');
    revalidatePath('/cari-jasa');
    revalidatePath('/cari-proyek');
    revalidatePath('/');
    return { ok: true as const, data: updated };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : 'Gagal melakukan takedown listing.',
    };
  }
}
