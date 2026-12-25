/**
 * File lib/api/origin.ts berfungsi sebagai middleware helper proteksi CSRF berbasis
 * validasi Same-Origin dan header Fetch Metadata (Sec-Fetch-Site) untuk seluruh
 * Route Handler mutasi (POST, PATCH, PUT, DELETE) di /api/v1/**.
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { problem } from "@/lib/api/problem";
import { logSecurityEvent } from "@/security/runtime/audit-logger";

// Header nilai Bearer token yang menandakan permintaan non-cookie (lewati cek CSRF cookie)
function hasBearerAuthorization(req: Request): boolean {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return false;
  return /^Bearer\s+\S+/i.test(authHeader.trim());
}

// Mengambil host pertama yang dinormalisasi dari x-forwarded-host atau host reverse proxy
function getExpectedHost(req: Request): string | null {
  const rawHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!rawHost) return null;
  const firstHost = rawHost.split(",")[0]?.trim().toLowerCase();
  return firstHost || null;
}

// Memvalidasi asal permintaan (Same-Origin) untuk mencegah serangan CSRF lintas situs
export function validateSameOrigin(req: Request): Response | null {
  // 1. Lewati pengecekan CSRF bila klien memakai autentikasi Authorization: Bearer
  if (hasBearerAuthorization(req)) {
    return null;
  }

  // 2. Tolak langsung bila browser menandai permintaan sebagai lintas situs (cross-site)
  const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
  const routePath = new URL(req.url).pathname;
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (secFetchSite === "cross-site") {
    // Catat penolakan CSRF cross-site ke stdout & audit log tanpa cookie/body
    logSecurityEvent("csrf.rejected", {
      ip: clientIp,
      route: routePath,
      result: "denied",
      reason: "CROSS_SITE_FETCH",
    });
    return problem(403, "Asal permintaan tidak diizinkan", {
      detail: "Permintaan lintas situs (cross-site) ditolak.",
    });
  }

  // 3. Jika header Origin tersedia, pastikan host-nya cocok dengan host tujuan permintaan
  const origin = req.headers.get("origin")?.trim();
  if (!origin) {
    // Izinkan permintaan internal/CLI/Vitest tanpa header Origin dan tanpa cross-site
    return null;
  }

  // Parse URL Origin secara aman agar nilai Origin rusak tidak memicu unhandled exception
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    logSecurityEvent("csrf.rejected", {
      ip: clientIp,
      route: routePath,
      result: "denied",
      reason: "INVALID_ORIGIN_HEADER",
    });
    return problem(403, "Asal permintaan tidak diizinkan", {
      detail: "Header Origin tidak valid.",
    });
  }

  const expectedHost = getExpectedHost(req);
  if (!expectedHost || originHost !== expectedHost) {
    logSecurityEvent("csrf.rejected", {
      ip: clientIp,
      route: routePath,
      result: "denied",
      reason: "ORIGIN_HOST_MISMATCH",
    });
    return problem(403, "Asal permintaan tidak diizinkan", {
      detail: "Asal permintaan (Origin) tidak cocok dengan host server.",
    });
  }

  return null;
}
