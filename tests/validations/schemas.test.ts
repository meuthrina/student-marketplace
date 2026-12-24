import { describe, expect, it } from 'vitest';
import {
  createOrderSchema,
  createProjectSchema,
  createServiceSchema,
  otpRequestSchema,
  otpVerifySchema,
  reviewKtmSchema,
  submitProposalSchema,
  verifyProofSchema,
  withdrawSchema,
} from '@/lib/validations/index';

describe('Zod 4 Validation Schemas (Studance v2)', () => {
  it('validates createServiceSchema and rejects foreign fields', () => {
    const valid = createServiceSchema.safeParse({
      title: 'Desain UI/UX Landing Page',
      category: 'UI/UX Design',
      description: 'Pembuatan wireframe dan desain high-fidelity Figma responsif.',
      packages: [
        {
          tier: 'BASIC',
          name: 'Paket Dasar',
          description: 'Satu halaman landing page responsif dengan revisi.',
          priceIdr: 250_000,
          deliveryDays: 5,
          maxRevisions: 2,
        },
      ],
    });
    expect(valid.success).toBe(true);

    const withExtra = createServiceSchema.safeParse({
      title: 'Desain UI/UX Landing Page',
      category: 'UI/UX Design',
      description: 'Pembuatan wireframe dan desain high-fidelity Figma responsif.',
      packages: [
        {
          tier: 'BASIC',
          name: 'Paket Dasar',
          description: 'Satu halaman landing page responsif dengan revisi.',
          priceIdr: 250_000,
          deliveryDays: 5,
        },
      ],
      hackerField: true,
    });
    expect(withExtra.success).toBe(false);
  });

  it('requires targetCampusDomain for CAMPUS_ONLY projects', () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const missingDomain = createProjectSchema.safeParse({
      title: 'Pengembangan Aplikasi Inventaris Lab',
      category: 'Web Development',
      description: 'Membangun aplikasi web internal laboratorium kampus.',
      budgetIdr: 1_500_000,
      deadlineAt: futureDate,
      visibility: 'CAMPUS_ONLY',
    });
    expect(missingDomain.success).toBe(false);

    const ok = createProjectSchema.safeParse({
      title: 'Pengembangan Aplikasi Inventaris Lab',
      category: 'Web Development',
      description: 'Membangun aplikasi web internal laboratorium kampus.',
      budgetIdr: 1_500_000,
      deadlineAt: futureDate,
      visibility: 'CAMPUS_ONLY',
      targetCampusDomain: 'universitaspertamina.ac.id',
    });
    expect(ok.success).toBe(true);
  });

  it('enforces discriminated union for createOrderSchema', () => {
    expect(
      createOrderSchema.safeParse({
        orderType: 'SERVICE',
        serviceId: 'svc-1',
        servicePackageId: 'pkg-1',
      }).success
    ).toBe(true);

    expect(
      createOrderSchema.safeParse({
        orderType: 'SERVICE',
        projectId: 'proj-1',
        proposalId: 'prop-1',
      }).success
    ).toBe(false);

    expect(
      createOrderSchema.safeParse({
        orderType: 'PROJECT',
        projectId: 'proj-1',
        proposalId: 'prop-1',
      }).success
    ).toBe(true);
  });

  it('validates proposal, withdraw, otp, portofolio, and admin schemas', () => {
    expect(
      submitProposalSchema.safeParse({
        bidAmountIdr: -100,
        durationDays: 5,
        strategyPitch: 'A'.repeat(40),
      }).success
    ).toBe(false);

    expect(
      withdrawSchema.safeParse({
        amountIdr: 5000,
        destinationNote: 'Mandiri 12345',
      }).success
    ).toBe(false);

    expect(
      otpRequestSchema.safeParse({
        action: 'REQUEST',
        campusEmail: 'mhs@gmail.com',
      }).success
    ).toBe(false);

    expect(
      otpVerifySchema.safeParse({
        action: 'VERIFY',
        campusEmail: 'mhs@student.universitaspertamina.ac.id',
        otpCode: '123456',
      }).success
    ).toBe(true);

    expect(
      verifyProofSchema.safeParse({
        proofId: 'proof-1',
        deliverableSha256: 'a'.repeat(64),
      }).success
    ).toBe(true);

    expect(
      reviewKtmSchema.safeParse({
        verificationId: 'ver-1',
        decision: 'REJECTED',
      }).success
    ).toBe(false);
  });
});
