/**
 * Konfigurasi Better Auth 1.x — Studance Unified Account (ADR-01)
 * Menggunakan Prisma Adapter (`lib/db.ts`) dan custom password hasher Argon2id.
 *
 * File ini mengatur seluruh siklus autentikasi pengguna: koneksi database,
 * validasi & hashing password Argon2id, perlindungan field role/status mahasiswa,
 * rate limiting login/register, audit logging otomatis, dan manajemen cookie Next.js.
 */

import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/lib/db';
import { readSecretEnv } from '@/lib/env';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { logSecurityEvent, maskEmail } from '@/security/runtime/audit-logger';

export const auth = betterAuth({
  // Baca secret sesi dari BETTER_AUTH_SECRET_FILE, /run/secrets/better_auth_secret, atau process.env
  secret: readSecretEnv('BETTER_AUTH_SECRET', ['AUTH_SECRET']),

  // Hubungkan Better Auth ke database PostgreSQL menggunakan instance Prisma dari lib/db.ts
  database: prismaAdapter(db, {
    provider: 'postgresql',
  }),

  // Konfigurasi autentikasi Email & Password dengan panjang 8-128 karakter dan Argon2id
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    password: {
      hash: async (password) => hashPassword(password),
      verify: async ({ hash, password }) => verifyPassword(hash, password),
    },
  },

  // Definisi kolom tambahan pada tabel User; `input: false` mencegah user mengisi/memalsukannya saat sign-up
  user: {
    additionalFields: {
      role: {
        type: ['USER', 'ADMIN'],
        required: false,
        defaultValue: 'USER',
        input: false, // Hanya bisa diubah oleh sistem/admin di backend, bukan dari input registrasi
      },
      studentStatus: {
        type: ['UNVERIFIED', 'PENDING_VALIDATION', 'VERIFIED', 'REJECTED'],
        required: false,
        defaultValue: 'UNVERIFIED',
        input: false, // Status verifikasi mahasiswa wajib melalui alur OTP/KTM resmi
      },
      campusDomain: {
        type: 'string',
        required: false,
        input: false,
      },
      campusName: {
        type: 'string',
        required: false,
        input: false,
      },
      isAvailable: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },

  // Pembatasan laju request bawaan Better Auth (khusus login & register dibatasi 5x per menit)
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },

  // Middleware pasca-autentikasi untuk mencatat event login & registrasi ke audit log berantai
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      // Hanya pantau endpoint login dan registrasi email
      if (ctx.path !== '/sign-in/email' && ctx.path !== '/sign-up/email') return;

      // Ambil email tersamar dan IP klien (tanpa pernah mencatat password/token)
      const rawEmail =
        typeof (ctx.body as { email?: unknown } | undefined)?.email === 'string'
          ? (ctx.body as { email: string }).email
          : '';
      const safeEmail = rawEmail ? maskEmail(rawEmail) : 'unknown';
      const clientIp =
        ctx.headers?.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;

      // Jika respons berupa APIError pada rute sign-in, catat sebagai percobaan login gagal
      if (ctx.context.returned instanceof APIError) {
        if (ctx.path === '/sign-in/email') {
          logSecurityEvent('auth.login_failed', {
            email: safeEmail,
            ip: clientIp,
            route: ctx.path,
            result: 'denied',
            reason: 'INVALID_CREDENTIALS',
          });
        }
      } else if (ctx.path === '/sign-in/email') {
        logSecurityEvent('auth.login_success', {
          email: safeEmail,
          ip: clientIp,
          route: ctx.path,
          result: 'ok',
        });
      } else if (ctx.path === '/sign-up/email') {
        logSecurityEvent('auth.register', {
          email: safeEmail,
          ip: clientIp,
          route: ctx.path,
          result: 'ok',
        });
      }
    }),
  },

  // Plugin wajib agar Better Auth dapat membaca dan menulis cookie sesi di Next.js App Router
  plugins: [nextCookies()],
});

// Tipe TypeScript hasil inferensi otomatis untuk objek sesi dan data user yang sedang login
export type AuthSession = typeof auth.$Infer.Session;
