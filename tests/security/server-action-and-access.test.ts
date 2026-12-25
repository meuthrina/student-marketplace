/**
 * Pengujian unit matriks kontrol akses (`lib/auth/guards.ts`) dan Server Actions
 * (`app/etalase-saya/actions.ts` & `app/admin/actions.ts`) menggunakan `vi.mock`.
 * Memastikan penegakan 401/403 menghentikan eksekusi sebelum menyentuh DAL maupun `next/cache`.
 * Acuan: docs/arsitektur.md (§5.1) & docs/keamanan.md (RBAC + Least Privilege)
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock `server-only` agar guard dan Server Action dapat diuji di lingkungan Vitest
vi.mock("server-only", () => ({}));

// Kumpulkan seluruh fungsi mock dengan `vi.hoisted` agar aman dari hoisting `vi.mock`
const {
  mockHeaders,
  mockRevalidatePath,
  mockRevalidateTag,
  mockGetSession,
  mockUserFindUnique,
  mockLogSecurityEvent,
  mockToggleAvailabilityDal,
  mockRotateSigningKeyDal,
  mockRevokeSigningKeyDal,
  mockReviewKtmDal,
  mockResolveDisputeDal,
  mockTakedownListingDal,
} = vi.hoisted(() => ({
  mockHeaders: vi.fn(async () => new Headers({ "x-forwarded-for": "127.0.0.1" })),
  mockRevalidatePath: vi.fn(),
  mockRevalidateTag: vi.fn(),
  mockGetSession: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockLogSecurityEvent: vi.fn(),
  mockToggleAvailabilityDal: vi.fn(),
  mockRotateSigningKeyDal: vi.fn(),
  mockRevokeSigningKeyDal: vi.fn(),
  mockReviewKtmDal: vi.fn(),
  mockResolveDisputeDal: vi.fn(),
  mockTakedownListingDal: vi.fn(),
}));

// Mock `next/headers` agar `requireSession` dapat membaca header tiruan tanpa request Next.js
vi.mock("next/headers", () => ({
  headers: mockHeaders,
}));

// Mock `next/cache` untuk memverifikasi revalidatePath dan revalidateTag hanya dipanggil saat diizinkan
vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
  revalidateTag: mockRevalidateTag,
}));

// Mock `auth.api.getSession` dari Better Auth
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: mockGetSession,
    },
  },
}));

// Mock `db.user.findUnique` pada Prisma Client untuk simulasi atribut user terkini
vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: mockUserFindUnique,
    },
  },
}));

// Mock logger audit keamanan agar tidak menulis berkas log saat unit test
vi.mock("@/security/runtime/audit-logger", () => ({
  logSecurityEvent: mockLogSecurityEvent,
}));

// Mock fungsi DAL mutasi jasa yang hanya boleh dipanggil jika guard lolos
vi.mock("@/lib/dal/jasa", async () => {
  const { requireVerifiedStudent } = await import("@/lib/auth/guards");
  return {
    toggleAvailability: async (nextAvailable: boolean) => {
      await requireVerifiedStudent();
      return mockToggleAvailabilityDal(nextAvailable);
    },
  };
});

// Mock fungsi DAL mutasi admin yang hanya boleh dipanggil jika guard peran ADMIN lolos
vi.mock("@/lib/dal/admin", async () => {
  const { requireRole } = await import("@/lib/auth/guards");
  return {
    reviewKtmVerification: async (input: unknown) => {
      await requireRole("ADMIN");
      return mockReviewKtmDal(input);
    },
    resolveDisputeTicket: async (input: unknown) => {
      await requireRole("ADMIN");
      return mockResolveDisputeDal(input);
    },
    takedownListing: async (input: unknown) => {
      await requireRole("ADMIN");
      return mockTakedownListingDal(input);
    },
    revokeSigningKey: async (
      requestHeaders?: Headers,
      input?: { kid: string; revokedSince: string; reason: string }
    ) => {
      await requireRole("ADMIN", requestHeaders);
      return mockRevokeSigningKeyDal(requestHeaders, input);
    },
    rotateSigningKey: async (
      requestHeaders?: Headers,
      options?: { reason?: string }
    ) => {
      await requireRole("ADMIN", requestHeaders);
      return mockRotateSigningKeyDal(requestHeaders, options);
    },
  };
});

import {
  AuthGuardError,
  requireRole,
  requireVerifiedStudent,
} from "@/lib/auth/guards";
import { toggleAvailabilityAction } from "@/app/etalase-saya/actions";
import {
  resolveDisputeAction,
  reviewKtmAction,
  revokeSigningKeyAction,
  rotateSigningKeyAction,
  takedownListingAction,
} from "@/app/admin/actions";

// Tipe aktor sintetis untuk matriks pengujian kontrol akses
type MockActorKey = "ANON" | "USER" | "VERIFIED" | "ADMIN";

// Peta profil aktor sintetis sesuai skema peran & status verifikasi Studance
const ACTOR_FIXTURES: Record<
  Exclude<MockActorKey, "ANON">,
  {
    id: string;
    email: string;
    name: string;
    role: "USER" | "ADMIN";
    studentStatus: "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED";
    campusDomain: string | null;
    campusName: string | null;
    isAvailable: boolean;
  }
> = {
  USER: {
    id: "user-biasa-1",
    email: "klien@example.com",
    name: "Klien Umum",
    role: "USER",
    studentStatus: "UNVERIFIED",
    campusDomain: null,
    campusName: null,
    isAvailable: false,
  },
  VERIFIED: {
    id: "mhs-verified-1",
    email: "mahasiswa@student.universitaspertamina.ac.id",
    name: "Mahasiswa Terverifikasi",
    role: "USER",
    studentStatus: "VERIFIED",
    campusDomain: "universitaspertamina.ac.id",
    campusName: "Universitas Pertamina",
    isAvailable: true,
  },
  ADMIN: {
    id: "admin-1",
    email: "admin@studance.id",
    name: "Admin Studance",
    role: "ADMIN",
    studentStatus: "UNVERIFIED",
    campusDomain: null,
    campusName: null,
    isAvailable: false,
  },
};

// Helper untuk menyetel sesi aktif tiruan sesuai aktor uji
function setupActorSession(actor: MockActorKey) {
  if (actor === "ANON") {
    mockGetSession.mockResolvedValueOnce(null);
    return;
  }
  const profile = ACTOR_FIXTURES[actor];
  mockGetSession.mockResolvedValueOnce({
    session: { id: `sess-${profile.id}` },
    user: { id: profile.id },
  });
  mockUserFindUnique.mockResolvedValueOnce(profile);
}

describe("Unit: Matriks Akses (lib/auth/guards.ts) & Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Matriks kontrol akses `it.each` untuk requireRole & requireVerifiedStudent
  it.each<{
    guardName: "requireRole(ADMIN)" | "requireRole(USER)" | "requireVerifiedStudent";
    actor: MockActorKey;
    expectedStatus: 200 | 401 | 403;
  }>([
    { guardName: "requireRole(ADMIN)", actor: "ANON", expectedStatus: 401 },
    { guardName: "requireRole(ADMIN)", actor: "USER", expectedStatus: 403 },
    { guardName: "requireRole(ADMIN)", actor: "VERIFIED", expectedStatus: 403 },
    { guardName: "requireRole(ADMIN)", actor: "ADMIN", expectedStatus: 200 },
    { guardName: "requireRole(USER)", actor: "ANON", expectedStatus: 401 },
    { guardName: "requireRole(USER)", actor: "USER", expectedStatus: 200 },
    { guardName: "requireRole(USER)", actor: "VERIFIED", expectedStatus: 200 },
    { guardName: "requireRole(USER)", actor: "ADMIN", expectedStatus: 403 },
    { guardName: "requireVerifiedStudent", actor: "ANON", expectedStatus: 401 },
    { guardName: "requireVerifiedStudent", actor: "USER", expectedStatus: 403 },
    { guardName: "requireVerifiedStudent", actor: "VERIFIED", expectedStatus: 200 },
    { guardName: "requireVerifiedStudent", actor: "ADMIN", expectedStatus: 403 },
  ])(
    "$guardName untuk aktor $actor menghasilkan status $expectedStatus",
    async ({ guardName, actor, expectedStatus }) => {
      setupActorSession(actor);

      // Fungsi pemanggil guard sesuai kasus matriks
      const invokeGuard = () => {
        if (guardName === "requireRole(ADMIN)") {
          return requireRole("ADMIN");
        }
        if (guardName === "requireRole(USER)") {
          return requireRole("USER");
        }
        return requireVerifiedStudent();
      };

      if (expectedStatus === 200) {
        const ctx = await invokeGuard();
        expect(ctx.userId).toBe(
          ACTOR_FIXTURES[actor as Exclude<MockActorKey, "ANON">].id
        );
        return;
      }

      try {
        await invokeGuard();
        expect.unreachable("Guard seharusnya melempar AuthGuardError");
      } catch (err) {
        expect(err).toBeInstanceOf(AuthGuardError);
        expect((err as AuthGuardError).status).toBe(expectedStatus);
      }
    }
  );

  // Pengujian Server Action `toggleAvailabilityAction` pada skenario 401, 403, dan 200
  describe("toggleAvailabilityAction (app/etalase-saya/actions.ts)", () => {
    it("menolak 401 tanpa sesi dan tidak memanggil DAL maupun revalidate", async () => {
      setupActorSession("ANON");

      await expect(toggleAvailabilityAction(false)).rejects.toMatchObject({
        name: "AuthGuardError",
        status: 401,
      });

      expect(mockToggleAvailabilityDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });

    it("menolak 403 untuk USER non-verified dan tidak memanggil DAL maupun revalidate", async () => {
      setupActorSession("USER");

      await expect(toggleAvailabilityAction(false)).rejects.toMatchObject({
        name: "AuthGuardError",
        status: 403,
      });

      expect(mockToggleAvailabilityDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });

    it("mengizinkan mahasiswa VERIFIED mengubah status ketersediaan dan memicu revalidate", async () => {
      setupActorSession("VERIFIED");
      mockToggleAvailabilityDal.mockResolvedValueOnce({ isAvailable: false });

      const result = await toggleAvailabilityAction(false);

      expect(result).toEqual({ isAvailable: false });
      expect(mockToggleAvailabilityDal).toHaveBeenCalledWith(false);
      expect(mockRevalidateTag).toHaveBeenCalledWith("katalog-jasa", "max");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/etalase-saya");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/cari-jasa");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });
  });

  // Pengujian Server Action `rotateSigningKeyAction` pada skenario 401, 403, dan 200
  describe("rotateSigningKeyAction (app/admin/actions.ts)", () => {
    it("menolak 401 tanpa sesi dan tidak memanggil DAL maupun revalidatePath", async () => {
      setupActorSession("ANON");

      const result = await rotateSigningKeyAction({ reason: "rotasi rutin" });

      expect(result.ok).toBe(false);
      expect(mockRotateSigningKeyDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("menolak 403 untuk aktor non-ADMIN (VERIFIED) dan tidak memanggil DAL maupun revalidatePath", async () => {
      setupActorSession("VERIFIED");

      const result = await rotateSigningKeyAction({ reason: "rotasi paksa" });

      expect(result.ok).toBe(false);
      expect(mockRotateSigningKeyDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("mengizinkan ADMIN merotasi kunci Ed25519 dan memicu revalidatePath", async () => {
      setupActorSession("ADMIN");
      // Tanggal deterministik untuk verifikasi serialisasi ISO pada respons Server Action
      const fixedDate = new Date("2026-12-25T10:00:00.000Z");
      mockRotateSigningKeyDal.mockResolvedValueOnce({
        keyId: "ed25519-20261225-01",
        status: "ACTIVE",
        fingerprintSha256: "abc123fingerprint",
        createdAt: fixedDate,
        deactivatedAt: null,
        revokedSince: null,
        revokedAt: null,
        revocationReason: null,
      });

      const result = await rotateSigningKeyAction({ reason: "rotasi berkala" });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.keyId).toBe("ed25519-20261225-01");
        expect(result.data.createdAt).toBe("2026-12-25T10:00:00.000Z");
      }
      expect(mockRotateSigningKeyDal).toHaveBeenCalledWith(undefined, {
        reason: "rotasi berkala",
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/profil");
    });
  });

  // Pengujian Server Action `revokeSigningKeyAction` pada skenario 401, 403, dan 200
  describe("revokeSigningKeyAction (app/admin/actions.ts)", () => {
    it("menolak 401 tanpa sesi dan tidak memanggil DAL maupun revalidatePath", async () => {
      setupActorSession("ANON");

      const result = await revokeSigningKeyAction({
        kid: "ed25519-01",
        revokedSince: "2026-12-25T00:00:00.000Z",
        reason: "kompromi kunci",
      });

      expect(result.ok).toBe(false);
      expect(mockRevokeSigningKeyDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("menolak 403 untuk USER non-ADMIN dan tidak memanggil DAL maupun revalidatePath", async () => {
      setupActorSession("USER");

      const result = await revokeSigningKeyAction({
        kid: "ed25519-01",
        revokedSince: "2026-12-25T00:00:00.000Z",
        reason: "kompromi kunci",
      });

      expect(result.ok).toBe(false);
      expect(mockRevokeSigningKeyDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("mengizinkan ADMIN mencabut kunci Ed25519 dan memicu revalidatePath", async () => {
      setupActorSession("ADMIN");
      // Tanggal deterministik untuk verifikasi serialisasi timestamp pencabutan
      const fixedDate = new Date("2026-12-25T11:00:00.000Z");
      mockRevokeSigningKeyDal.mockResolvedValueOnce({
        keyId: "ed25519-01",
        status: "REVOKED",
        fingerprintSha256: "abc123fingerprint",
        createdAt: fixedDate,
        deactivatedAt: fixedDate,
        revokedSince: fixedDate,
        revokedAt: fixedDate,
        revocationReason: "kompromi kunci",
      });

      const result = await revokeSigningKeyAction({
        kid: "ed25519-01",
        revokedSince: "2026-12-25T11:00:00.000Z",
        reason: "kompromi kunci",
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.status).toBe("REVOKED");
        expect(result.data.revokedAt).toBe("2026-12-25T11:00:00.000Z");
      }
      expect(mockRevokeSigningKeyDal).toHaveBeenCalledTimes(1);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/profil");
    });
  });

  // Pengujian Server Action admin lainnya (reviewKtm, resolveDispute, takedownListing)
  describe("reviewKtmAction, resolveDisputeAction & takedownListingAction", () => {
    it("menolak 403 seluruh aksi moderasi admin untuk aktor VERIFIED tanpa menyentuh DAL", async () => {
      setupActorSession("VERIFIED");
      const r1 = await reviewKtmAction({
        verificationId: "ver-1",
        decision: "APPROVED",
      });
      setupActorSession("VERIFIED");
      const r2 = await resolveDisputeAction({
        disputeId: "disp-1",
        decision: "RESOLVED_RELEASE_PROVIDER",
        resolutionNote: "Bukti valid",
      });
      setupActorSession("VERIFIED");
      const r3 = await takedownListingAction({
        listingType: "SERVICE",
        listingId: "svc-1",
        reason: "Melanggar etika akademik",
      });

      expect(r1.ok).toBe(false);
      expect(r2.ok).toBe(false);
      expect(r3.ok).toBe(false);
      expect(mockReviewKtmDal).not.toHaveBeenCalled();
      expect(mockResolveDisputeDal).not.toHaveBeenCalled();
      expect(mockTakedownListingDal).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("mengizinkan ADMIN menjalankan reviewKtmAction, resolveDisputeAction, dan takedownListingAction", async () => {
      setupActorSession("ADMIN");
      mockReviewKtmDal.mockResolvedValueOnce({ id: "ver-1", status: "APPROVED" });
      const r1 = await reviewKtmAction({
        verificationId: "ver-1",
        decision: "APPROVED",
      });

      setupActorSession("ADMIN");
      mockResolveDisputeDal.mockResolvedValueOnce({ id: "disp-1", status: "RESOLVED" });
      const r2 = await resolveDisputeAction({
        disputeId: "disp-1",
        decision: "RESOLVED_REFUND_CLIENT",
        resolutionNote: "Dana dikembalikan",
      });

      setupActorSession("ADMIN");
      mockTakedownListingDal.mockResolvedValueOnce({ id: "svc-1", status: "TAKEDOWN" });
      const r3 = await takedownListingAction({
        listingType: "SERVICE",
        listingId: "svc-1",
        reason: "Pelanggaran aturan",
      });

      expect(r1.ok).toBe(true);
      expect(r2.ok).toBe(true);
      expect(r3.ok).toBe(true);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/pesanan");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/dompet");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/cari-jasa");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/cari-proyek");
    });

    it("menangani galat non-Error dan mengembalikan pesan fallback pada aksi admin", async () => {
      setupActorSession("ADMIN");
      mockReviewKtmDal.mockRejectedValueOnce("non-error-ktm");
      const r1 = await reviewKtmAction({ verificationId: "v", decision: "REJECTED" });

      setupActorSession("ADMIN");
      mockResolveDisputeDal.mockRejectedValueOnce("non-error-dispute");
      const r2 = await resolveDisputeAction({
        disputeId: "d",
        decision: "RESOLVED_REFUND_CLIENT",
        resolutionNote: "n",
      });

      setupActorSession("ADMIN");
      mockTakedownListingDal.mockRejectedValueOnce("non-error-takedown");
      const r3 = await takedownListingAction({
        listingType: "PROJECT",
        listingId: "p",
        reason: "r",
      });

      setupActorSession("ADMIN");
      mockRotateSigningKeyDal.mockRejectedValueOnce("non-error-rotate");
      const r4 = await rotateSigningKeyAction();

      setupActorSession("ADMIN");
      mockRevokeSigningKeyDal.mockRejectedValueOnce("non-error-revoke");
      const r5 = await revokeSigningKeyAction({
        kid: "k",
        revokedSince: "2026-12-25T00:00:00.000Z",
        reason: "r",
      });

      expect(r1).toEqual({ ok: false, error: "Gagal memproses validasi KTM." });
      expect(r2).toEqual({ ok: false, error: "Gagal memutuskan sengketa." });
      expect(r3).toEqual({ ok: false, error: "Gagal melakukan takedown listing." });
      expect(r4).toEqual({ ok: false, error: "Gagal merotasi kunci Ed25519." });
      expect(r5).toEqual({ ok: false, error: "Gagal mencabut kunci Ed25519." });
    });

    it("memetakan timestamp opsional null/non-null pada rotateSigningKeyAction & revokeSigningKeyAction serta menolak 401 jika user dihapus di DB", async () => {
      // Simulasikan sesi ada tetapi user sudah terhapus di PostgreSQL (guards.ts baris 82)
      mockGetSession.mockResolvedValueOnce({
        session: { id: "sess-deleted" },
        user: { id: "deleted-user" },
      });
      mockUserFindUnique.mockResolvedValueOnce(null);
      await expect(requireRole("ADMIN")).rejects.toMatchObject({ status: 401 });

      // Cabang timestamp non-null pada rotateSigningKeyAction
      const ts = new Date("2026-12-25T12:00:00.000Z");
      setupActorSession("ADMIN");
      mockRotateSigningKeyDal.mockResolvedValueOnce({
        keyId: "ed-2",
        status: "ACTIVE",
        fingerprintSha256: "fp-2",
        createdAt: ts,
        deactivatedAt: ts,
        revokedSince: ts,
        revokedAt: ts,
        revocationReason: null,
      });
      const rot = await rotateSigningKeyAction({ reason: "   " });
      expect(rot.ok).toBe(true);

      // Cabang timestamp null pada revokeSigningKeyAction
      setupActorSession("ADMIN");
      mockRevokeSigningKeyDal.mockResolvedValueOnce({
        keyId: "ed-3",
        status: "REVOKED",
        fingerprintSha256: "fp-3",
        createdAt: ts,
        deactivatedAt: null,
        revokedSince: null,
        revokedAt: null,
        revocationReason: "cabut",
      });
      const rev = await revokeSigningKeyAction({
        kid: "ed-3",
        revokedSince: "2026-12-25T12:00:00.000Z",
        reason: "cabut",
      });
      expect(rev.ok).toBe(true);
    });
  });
});
