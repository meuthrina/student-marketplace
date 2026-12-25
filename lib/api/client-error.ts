/**
 * File lib/api/client-error.ts berfungsi sebagai helper terpusat sisi klien untuk
 * membaca respons galat API berformat RFC 9457 (application/problem+json) dan
 * memetakan kode status HTTP ke pesan Bahasa Indonesia yang ramah serta konsisten
 * tanpa membocorkan stack trace maupun detail internal server.
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

// Struktur hasil pembacaan pesan galat API untuk komponen antarmuka klien
export interface ParsedProblemMessage {
  message: string;
  fieldErrors?: Record<string, string[]>;
}

// Bentuk minimal body RFC 9457 yang diharapkan dari endpoint /api/v1/**
interface ProblemBody {
  title?: string;
  detail?: string;
  message?: string;
  errors?: Record<string, string[] | undefined>;
}

// Pemetaan pesan Bahasa Indonesia default berdasarkan kode status HTTP
function defaultMessageForStatus(status: number, fallbackMessage?: string): string {
  switch (status) {
    case 400:
      return "Format permintaan tidak valid. Periksa kembali data yang dikirim.";
    case 401:
      return "Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.";
    case 403:
      return "Anda tidak memiliki izin untuk melakukan tindakan ini.";
    case 404:
      return "Data atau sumber daya yang diminta tidak ditemukan.";
    case 409:
      return "Terjadi konflik dengan status data saat ini. Muat ulang halaman lalu coba lagi.";
    case 422:
      return "Data yang dimasukkan belum memenuhi ketentuan validasi.";
    case 429:
      return "Terlalu banyak permintaan. Silakan tunggu beberapa saat sebelum mencoba lagi.";
    default:
      if (status >= 500) {
        return "Terjadi kendala pada server. Silakan coba kembali beberapa saat lagi.";
      }
      return fallbackMessage ?? "Permintaan gagal diproses. Silakan coba lagi.";
  }
}

// Membersihkan peta fieldErrors agar hanya berisi array string yang valid
function normalizeFieldErrors(
  rawErrors?: Record<string, string[] | undefined>
): Record<string, string[]> | undefined {
  if (!rawErrors || typeof rawErrors !== "object") return undefined;

  const cleaned: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(rawErrors)) {
    if (Array.isArray(value) && value.length > 0) {
      const messages = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
      if (messages.length > 0) {
        cleaned[key] = messages;
      }
    }
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

// Membaca respons HTTP gagal (RFC 9457) menjadi pesan pengguna yang aman & terstruktur
export async function parseProblemMessage(
  res: Response,
  fallbackMessage?: string
): Promise<ParsedProblemMessage> {
  // Baca JSON secara aman agar respons non-JSON tidak memicu unhandled exception
  const data = (await res.json().catch(() => null)) as ProblemBody | null;
  const fieldErrors = normalizeFieldErrors(data?.errors);

  // Untuk error 500+, selalu gunakan pesan umum agar detail teknis server tidak bocor
  if (res.status >= 500) {
    return {
      message: fallbackMessage && fallbackMessage.trim()
        ? fallbackMessage
        : defaultMessageForStatus(res.status),
    };
  }

  // Ambil pesan paling spesifik yang aman dari RFC 9457 (`detail`), lalu `message`, lalu fallback status
  const serverMessage =
    (typeof data?.detail === "string" && data.detail.trim()) ||
    (typeof data?.message === "string" && data.message.trim()) ||
    "";

  return {
    message: serverMessage || defaultMessageForStatus(res.status, fallbackMessage),
    ...(fieldErrors ? { fieldErrors } : {}),
  };
}
