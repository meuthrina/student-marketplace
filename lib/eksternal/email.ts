/**
 * File lib/eksternal/email.ts berfungsi sebagai adapter integrasi layanan eksternal
 * email transaksional/sandbox (Mailtrap, Brevo, atau Resend) untuk pengiriman kode OTP
 * verifikasi email kampus (*.ac.id) dan notifikasi status pesanan. Dilengkapi timeout
 * 4 detik, validasi respons Zod 4, serta mekanisme fallback halus tanpa unhandled exception.
 * Acuan: docs/arsitektur.md & docs/kebutuhan.md
 */

import "server-only";
import { z } from "zod";
import { getServerEnv, type ServerEnv } from "@/lib/env";
import { maskEmail } from "@/security/runtime/audit-logger";

// Batas timeout HTTP untuk pemanggilan API vendor email agar request utama tidak menggantung
const EMAIL_REQUEST_TIMEOUT_MS = 4000;

// Jenis hasil pengiriman email (sukses atau fallback aman)
export type EmailProviderName = ServerEnv["EMAIL_PROVIDER"];

// Kontrak hasil pengiriman email yang konsisten untuk seluruh pemanggil DAL
export interface EmailSendResult {
  sent: boolean;
  fallback: boolean;
  provider: EmailProviderName;
  messageId?: string;
  reason?: string;
}

// Payload umum untuk mengirim satu email transaksional
interface SendEmailPayload {
  to: string;
  subject: string;
  text: string;
}

// Skema respons sukses Mailtrap Email Sandbox
const mailtrapResponseSchema = z.object({
  success: z.boolean().optional(),
  message_ids: z.array(z.string()).min(1).optional(),
});

// Skema respons sukses Brevo Transactional Email API
const brevoResponseSchema = z.object({
  messageId: z.string().min(1),
});

// Skema respons sukses Resend Email API
const resendResponseSchema = z.object({
  id: z.string().min(1),
});

// Membentuk pesan fallback dan mencatat peringatan server tanpa membocorkan API key maupun OTP
function buildFallback(
  provider: EmailProviderName,
  reason: string,
  recipient?: string
): EmailSendResult {
  const maskedTo = recipient ? maskEmail(recipient) : "unknown";
  console.warn(
    `[EMAIL FALLBACK] provider=${provider} to=${maskedTo} reason=${reason}`
  );
  return {
    sent: false,
    fallback: true,
    provider,
    reason,
  };
}

// Membangun URL, header autentikasi, dan body JSON sesuai spesifikasi masing-masing vendor
function buildVendorRequest(
  env: ServerEnv,
  payload: SendEmailPayload
): { url: string; headers: Record<string, string>; body: Record<string, unknown> } | null {
  const apiKey = env.EMAIL_API_KEY;
  if (!apiKey) return null;

  if (env.EMAIL_PROVIDER === "mailtrap") {
    const inboxId = env.MAILTRAP_INBOX_ID;
    const url =
      env.EMAIL_API_URL ??
      (inboxId ? `https://sandbox.api.mailtrap.io/api/send/${inboxId}` : null);
    if (!url) return null;

    return {
      url,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: {
        from: { email: env.EMAIL_FROM, name: "Studance" },
        to: [{ email: payload.to }],
        subject: payload.subject,
        text: payload.text,
      },
    };
  }

  if (env.EMAIL_PROVIDER === "brevo") {
    return {
      url: env.EMAIL_API_URL ?? "https://api.brevo.com/v3/smtp/email",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: {
        sender: { email: env.EMAIL_FROM, name: "Studance" },
        to: [{ email: payload.to }],
        subject: payload.subject,
        textContent: payload.text,
      },
    };
  }

  if (env.EMAIL_PROVIDER === "resend") {
    return {
      url: env.EMAIL_API_URL ?? "https://api.resend.com/emails",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: {
        from: env.EMAIL_FROM,
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
      },
    };
  }

  return null;
}

// Mengekstrak ID pesan dari JSON respons vendor dan memvalidasinya dengan Zod 4
function parseVendorMessageId(
  provider: EmailProviderName,
  json: unknown
): string | null {
  if (provider === "mailtrap") {
    const parsed = mailtrapResponseSchema.safeParse(json);
    if (!parsed.success || parsed.data.success === false) return null;
    return parsed.data.message_ids?.[0] ?? "mailtrap-accepted";
  }

  if (provider === "brevo") {
    const parsed = brevoResponseSchema.safeParse(json);
    return parsed.success ? parsed.data.messageId : null;
  }

  if (provider === "resend") {
    const parsed = resendResponseSchema.safeParse(json);
    return parsed.success ? parsed.data.id : null;
  }

  return null;
}

// Mengirim email transaksional melalui HTTP API vendor dengan timeout & fallback halus
async function sendEmail(payload: SendEmailPayload): Promise<EmailSendResult> {
  // Baca konfigurasi env secara aman agar tidak melempar exception pada mode minimal/test
  let env: ServerEnv;
  try {
    env = getServerEnv();
  } catch {
    return buildFallback("disabled", "ENV_NOT_CONFIGURED", payload.to);
  }

  // Kembalikan fallback segera bila layanan email dinonaktifkan atau API key kosong
  if (env.EMAIL_PROVIDER === "disabled" || !env.EMAIL_API_KEY) {
    return buildFallback("disabled", "EMAIL_DISABLED", payload.to);
  }

  // Siapkan konfigurasi permintaan HTTP khusus vendor terpilih
  const vendorReq = buildVendorRequest(env, payload);
  if (!vendorReq) {
    return buildFallback(env.EMAIL_PROVIDER, "VENDOR_CONFIG_INCOMPLETE", payload.to);
  }

  try {
    // Eksekusi panggilan HTTP eksternal dengan batas waktu 4 detik (cegah hung request)
    const response = await fetch(vendorReq.url, {
      method: "POST",
      headers: vendorReq.headers,
      body: JSON.stringify(vendorReq.body),
      signal: AbortSignal.timeout(EMAIL_REQUEST_TIMEOUT_MS),
    });

    // Tangani kegagalan status HTTP (429 rate limit, 4xx, atau 5xx) tanpa membocorkan respons mentah
    if (!response.ok) {
      return buildFallback(
        env.EMAIL_PROVIDER,
        `HTTP_${response.status}`,
        payload.to
      );
    }

    // Validasi struktur JSON respons vendor menggunakan Zod 4 sebelum dianggap terkirim
    const rawJson: unknown = await response.json().catch(() => null);
    const messageId = parseVendorMessageId(env.EMAIL_PROVIDER, rawJson);
    if (!messageId) {
      return buildFallback(
        env.EMAIL_PROVIDER,
        "INVALID_VENDOR_RESPONSE",
        payload.to
      );
    }

    return {
      sent: true,
      fallback: false,
      provider: env.EMAIL_PROVIDER,
      messageId,
    };
  } catch (error) {
    // Bedakan kasus timeout jaringan dari kegagalan koneksi umum
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return buildFallback(
      env.EMAIL_PROVIDER,
      isTimeout ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
      payload.to
    );
  }
}

// Parameter pengiriman email kode OTP verifikasi kampus (*.ac.id)
export interface SendCampusOtpEmailInput {
  to: string;
  otpCode: string;
  expiresInMinutes: number;
}

// Mengirim email kode OTP verifikasi mahasiswa ke alamat email kampus (*.ac.id)
export async function sendCampusOtpEmail(
  input: SendCampusOtpEmailInput
): Promise<EmailSendResult> {
  const subject = "Kode Verifikasi Email Kampus Studance";
  const text = [
    "Halo,",
    "",
    `Kode OTP verifikasi email kampus Studance Anda adalah: ${input.otpCode}`,
    `Kode ini berlaku selama ${input.expiresInMinutes} menit dan hanya dapat digunakan satu kali.`,
    "",
    "Jika Anda tidak meminta verifikasi ini, abaikan email ini.",
  ].join("\n");

  return sendEmail({ to: input.to, subject, text });
}

// Parameter pengiriman email notifikasi perubahan status pesanan
export interface SendOrderStatusEmailInput {
  to: string;
  orderId: string;
  statusLabel: string;
  summary: string;
}

// Mengirim email notifikasi status pesanan (seperti ACC selesai) secara best-effort
export async function sendOrderStatusEmail(
  input: SendOrderStatusEmailInput
): Promise<EmailSendResult> {
  const subject = `[Studance] Status Pesanan ${input.statusLabel}`;
  const text = [
    "Halo,",
    "",
    `ID Pesanan: ${input.orderId}`,
    `Status Terbaru: ${input.statusLabel}`,
    "",
    input.summary,
  ].join("\n");

  return sendEmail({ to: input.to, subject, text });
}
