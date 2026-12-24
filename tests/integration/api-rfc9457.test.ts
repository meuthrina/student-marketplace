import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('server-only', () => ({}));

import { GET as getJasa, POST as postJasa } from '@/app/api/v1/jasa/route';
import { POST as postWithdraw } from '@/app/api/v1/dompet/withdraw/route';
import { POST as postVerifyPortfolio } from '@/app/api/v1/portofolio/verifikasi/route';
import { auth } from '@/lib/auth/index';

describe('Integrasi: Kontrak RFC 9457 pada Route Handler /api/v1/**', () => {
  it('[API-POS-01] GET /api/v1/jasa mengembalikan 200 dengan struktur { data, meta }', async () => {
    const req = new NextRequest('http://localhost:3000/api/v1/jasa?page=1&limit=5');
    const res = await getJasa(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: unknown[]; meta: { page: number } };
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta.page).toBe(1);
  });

  it('[API-NEG-01] POST /api/v1/jasa tanpa sesi mengembalikan 401 RFC 9457 tanpa stack', async () => {
    const spy = vi.spyOn(auth.api, 'getSession').mockResolvedValue(null);
    const req = new NextRequest('http://localhost:3000/api/v1/jasa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test' }),
    });
    const res = await postJasa(req);
    expect(res.status).toBe(401);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.status).toBe(401);
    expect(body.stack).toBeUndefined();
    spy.mockRestore();
  });

  it('[API-NEG-02] POST /api/v1/dompet/withdraw tanpa sesi mengembalikan 401 RFC 9457', async () => {
    const spy = vi.spyOn(auth.api, 'getSession').mockResolvedValue(null);
    const req = new NextRequest('http://localhost:3000/api/v1/dompet/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountIdr: 50_000, destinationNote: 'Bank Uji' }),
    });
    const res = await postWithdraw(req);
    expect(res.status).toBe(401);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.stack).toBeUndefined();
    spy.mockRestore();
  });

  it('[API-NEG-03] POST /api/v1/portofolio/verifikasi payload invalid mengembalikan 422 RFC 9457', async () => {
    const req = new NextRequest('http://localhost:3000/api/v1/portofolio/verifikasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proofId: '', deliverableSha256: 'bukan-hash-hex' }),
    });
    const res = await postVerifyPortfolio(req);
    expect(res.status).toBe(422);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.status).toBe(422);
    expect(body.stack).toBeUndefined();
  });

  it('[API-NEG-04] POST /api/v1/portofolio/verifikasi proofId fiktif mengembalikan 404 RFC 9457', async () => {
    const req = new NextRequest('http://localhost:3000/api/v1/portofolio/verifikasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proofId: 'proof-tidak-pernah-ada' }),
    });
    const res = await postVerifyPortfolio(req);
    expect(res.status).toBe(404);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.status).toBe(404);
    expect(body.stack).toBeUndefined();
  });
});
