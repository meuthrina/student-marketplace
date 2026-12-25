'use server';

import { revalidatePath } from 'next/cache';
import {
  resolveDisputeTicket,
  reviewKtmVerification,
  revokeSigningKey,
  rotateSigningKey,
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

export async function rotateSigningKeyAction(input?: { reason?: string }) {
  try {
    const created = await rotateSigningKey(
      undefined,
      input?.reason?.trim() ? { reason: input.reason.trim() } : undefined
    );
    revalidatePath('/admin');
    revalidatePath('/profil');
    return {
      ok: true as const,
      data: {
        keyId: created.keyId,
        status: created.status,
        fingerprintSha256: created.fingerprintSha256,
        createdAt: created.createdAt.toISOString(),
        deactivatedAt: created.deactivatedAt
          ? created.deactivatedAt.toISOString()
          : null,
        revokedSince: created.revokedSince
          ? created.revokedSince.toISOString()
          : null,
        revokedAt: created.revokedAt ? created.revokedAt.toISOString() : null,
        revocationReason: created.revocationReason,
      },
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : 'Gagal merotasi kunci Ed25519.',
    };
  }
}

export async function revokeSigningKeyAction(input: {
  kid: string;
  revokedSince: string;
  reason: string;
}) {
  try {
    const updated = await revokeSigningKey(undefined, input);
    revalidatePath('/admin');
    revalidatePath('/profil');
    return {
      ok: true as const,
      data: {
        keyId: updated.keyId,
        status: updated.status,
        fingerprintSha256: updated.fingerprintSha256,
        createdAt: updated.createdAt.toISOString(),
        deactivatedAt: updated.deactivatedAt
          ? updated.deactivatedAt.toISOString()
          : null,
        revokedSince: updated.revokedSince
          ? updated.revokedSince.toISOString()
          : null,
        revokedAt: updated.revokedAt ? updated.revokedAt.toISOString() : null,
        revocationReason: updated.revocationReason,
      },
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : 'Gagal mencabut kunci Ed25519.',
    };
  }
}
