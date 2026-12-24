import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { problem, problemTooManyRequests, problemUnauthorized } from '@/lib/api/problem';
import { validateUploadedFile } from '@/security/runtime/file-validator';
import { checkRateLimit, resetRateLimiter } from '@/security/runtime/rate-limiter';
import { appendAuditLog, verifyAuditLogChain } from '@/security/runtime/audit-logger';

describe('Security Runtime & RFC 9457 Problem Helpers', () => {
  it('returns application/problem+json for RFC 9457 helpers', async () => {
    const res = problemUnauthorized('Sesi diperlukan.');
    expect(res.status).toBe(401);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    const body = (await res.json()) as { status: number; title: string; detail: string };
    expect(body.status).toBe(401);
    expect(body.detail).toBe('Sesi diperlukan.');

    const rateRes = problemTooManyRequests('Terlalu banyak permintaan.', 45);
    expect(rateRes.status).toBe(429);
    expect(rateRes.headers.get('Retry-After')).toBe('45');

    const generic = problem(404, 'Not Found', { detail: 'Tidak ditemukan.' });
    expect(generic.status).toBe(404);
  });

  it('validates uploaded file magic bytes and rejects spoofing/traversal', () => {
    const pdfBuf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n', 'ascii');
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    expect(validateUploadedFile('laporan.pdf', pdfBuf).valid).toBe(true);
    expect(validateUploadedFile('ktm.png', pngBuf).valid).toBe(true);
    expect(validateUploadedFile('foto.jpg', jpgBuf).valid).toBe(true);

    // Spoofing: PNG bytes diklaim sebagai PDF
    expect(validateUploadedFile('palsu.pdf', pngBuf).valid).toBe(false);
    // Ekstensi terlarang
    expect(validateUploadedFile('shell.exe', pdfBuf).valid).toBe(false);
    // Path traversal
    expect(validateUploadedFile('../rahasia.pdf', pdfBuf).valid).toBe(false);
  });

  it('enforces sliding window rate limits', () => {
    resetRateLimiter();
    const cfg = { windowMs: 60_000, maxRequests: 2 };
    expect(checkRateLimit('ip:1', cfg, 1000).allowed).toBe(true);
    expect(checkRateLimit('ip:1', cfg, 2000).allowed).toBe(true);
    const blocked = checkRateLimit('ip:1', cfg, 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    // Setelah window berlalu
    expect(checkRateLimit('ip:1', cfg, 62_000).allowed).toBe(true);
  });

  it('detects tampering in HMAC-SHA256 hash-chained audit log', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studance-audit-'));
    const logFilePath = path.join(tmpDir, 'audit.jsonl');
    const masterKey = randomBytes(32);

    try {
      appendAuditLog('auth.login_success', { email: 'u***@studance.local' }, { logFilePath, masterKey });
      appendAuditLog('ledger.mutation', { type: 'WITHDRAW', amountIdr: 50_000 }, { logFilePath, masterKey });

      const validCheck = verifyAuditLogChain({ logFilePath, masterKey });
      expect(validCheck.valid).toBe(true);
      expect(validCheck.totalEntries).toBe(2);

      // Modifikasi 1 karakter pada entri kedua
      const content = fs.readFileSync(logFilePath, 'utf-8');
      const tampered = content.replace('50000', '90000');
      fs.writeFileSync(logFilePath, tampered, 'utf-8');

      const brokenCheck = verifyAuditLogChain({ logFilePath, masterKey });
      expect(brokenCheck.valid).toBe(false);
      expect(brokenCheck.brokenAtIndex).toBe(1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
