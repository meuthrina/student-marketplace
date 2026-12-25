/**
 * Pengujian unit untuk adapter layanan eksternal email transaksional/sandbox
 * (`lib/eksternal/email.ts`) dengan mock `fetch` penuh (tanpa jaringan luar
 * maupun kredensial asli) guna memverifikasi degradasi halus dan validasi Zod 4.
 * Acuan: docs/arsitektur.md & docs/kebutuhan.md
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Bypass penanda runtime server-only saat dieksekusi oleh Vitest
vi.mock("server-only", () => ({}));

import {
  sendCampusOtpEmail,
  sendOrderStatusEmail,
} from "@/lib/eksternal/email";

// Helper untuk mengatur variabel env minimum agar getServerEnv() valid saat uji
function setBaseEmailEnv(overrides: Record<string, string | undefined> = {}) {
  vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:5433/studance_test");
  vi.stubEnv("BETTER_AUTH_SECRET", "s".repeat(32));
  vi.stubEnv("EMAIL_PROVIDER", "disabled");
  vi.stubEnv("EMAIL_API_KEY", "");
  vi.stubEnv("EMAIL_API_URL", "");
  vi.stubEnv("EMAIL_FROM", "no-reply@studance.local");
  vi.stubEnv("MAILTRAP_INBOX_ID", "");

  for (const [key, value] of Object.entries(overrides)) {
    vi.stubEnv(key, value ?? "");
  }
}

describe("Layanan Eksternal Email (lib/eksternal/email.ts)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setBaseEmailEnv();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  // Kasus 1: Provider disabled / API key kosong tidak boleh memanggil fetch
  it("mengembalikan fallback tanpa memanggil fetch saat EMAIL_API_KEY kosong", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendCampusOtpEmail({
      to: "mhs@student.universitaspertamina.ac.id",
      otpCode: "123456",
      expiresInMinutes: 15,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.sent).toBe(false);
    expect(result.fallback).toBe(true);
    expect(result.provider).toBe("disabled");
  });

  // Kasus 2: Pengiriman sukses melalui provider Resend mengembalikan messageId
  it("mengembalikan sent=true dan messageId saat vendor Resend merespons 200 valid", async () => {
    setBaseEmailEnv({
      EMAIL_PROVIDER: "resend",
      EMAIL_API_KEY: "re_test_dummy_key",
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "msg_resend_001" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendCampusOtpEmail({
      to: "mhs@student.universitaspertamina.ac.id",
      otpCode: "654321",
      expiresInMinutes: 15,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      sent: true,
      fallback: false,
      provider: "resend",
      messageId: "msg_resend_001",
    });
  });

  // Kasus 3: Pengiriman notifikasi pesanan sukses melalui provider Brevo
  it("mendukung sendOrderStatusEmail sukses melalui provider Brevo", async () => {
    setBaseEmailEnv({
      EMAIL_PROVIDER: "brevo",
      EMAIL_API_KEY: "xkeysib_dummy_key",
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ messageId: "<brevo-msg-01>" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendOrderStatusEmail({
      to: "klien@studance.test",
      orderId: "ord-123",
      statusLabel: "Selesai (ACC)",
      summary: "Pesanan telah disetujui klien.",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      sent: true,
      fallback: false,
      provider: "brevo",
      messageId: "<brevo-msg-01>",
    });
  });

  // Kasus 4: Kegagalan HTTP 503 dan 429 menghasilkan fallback halus tanpa exception
  it.each([503, 429])(
    "mengembalikan fallback halus tanpa unhandled exception pada HTTP %i",
    async (status) => {
      setBaseEmailEnv({
        EMAIL_PROVIDER: "resend",
        EMAIL_API_KEY: "re_test_dummy_key",
      });

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "vendor error" }), { status })
      );
      vi.stubGlobal("fetch", fetchMock);

      const result = await sendOrderStatusEmail({
        to: "klien@studance.test",
        orderId: "ord-999",
        statusLabel: "Selesai (ACC)",
        summary: "Uji degradasi halus vendor.",
      });

      expect(result.sent).toBe(false);
      expect(result.fallback).toBe(true);
      expect(result.reason).toBe(`HTTP_${status}`);
    }
  );

  // Kasus 5: Timeout / network abort mengembalikan fallback REQUEST_TIMEOUT
  it("mengembalikan fallback halus saat fetch mengalami AbortError/timeout", async () => {
    setBaseEmailEnv({
      EMAIL_PROVIDER: "resend",
      EMAIL_API_KEY: "re_test_dummy_key",
    });

    const abortErr = new Error("The operation was aborted.");
    abortErr.name = "AbortError";
    const fetchMock = vi.fn().mockRejectedValue(abortErr);
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendCampusOtpEmail({
      to: "mhs@student.universitaspertamina.ac.id",
      otpCode: "111222",
      expiresInMinutes: 15,
    });

    expect(result.sent).toBe(false);
    expect(result.fallback).toBe(true);
    expect(result.reason).toBe("REQUEST_TIMEOUT");
  });

  // Kasus 6: Respons JSON vendor yang berubah struktur ditolak oleh skema Zod 4
  it("mengembalikan fallback INVALID_VENDOR_RESPONSE saat respons JSON gagal validasi Zod", async () => {
    setBaseEmailEnv({
      EMAIL_PROVIDER: "mailtrap",
      EMAIL_API_KEY: "mt_dummy_key",
      MAILTRAP_INBOX_ID: "123456",
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendCampusOtpEmail({
      to: "mhs@student.universitaspertamina.ac.id",
      otpCode: "999888",
      expiresInMinutes: 15,
    });

    expect(result.sent).toBe(false);
    expect(result.fallback).toBe(true);
    expect(result.reason).toBe("INVALID_VENDOR_RESPONSE");
  });
});
