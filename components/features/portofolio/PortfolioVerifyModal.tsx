'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  X,
  BadgeCheck,
  ExternalLink,
} from 'lucide-react';

export interface PortfolioVerifyModalProps {
  proofId: string;
  title: string;
  deliverableSha256: string;
}

type AuditStatus =
  | 'SAH'
  | 'SAH_SEBELUM_CABUT'
  | 'MENCURIGAKAN'
  | 'RUSAK'
  | 'TIDAK_DIKENAL';

interface VerifyResponse {
  valid: boolean;
  auditStatus: AuditStatus;
  keyId: string;
  keyStatus: 'ACTIVE' | 'DEACTIVATED' | 'REVOKED';
  keyRevoked: boolean;
  fingerprintSha256: string;
  revokedSince: string | null;
  reason: string;
  signedAt: string | null;
}

const AUDIT_STATUS_META: Record<
  AuditStatus,
  { label: string; badgeClass: string; boxClass: string }
> = {
  SAH: {
    label: 'SAH',
    badgeClass: 'bg-[#0F9D6E] text-white',
    boxClass: 'bg-[#E6F7F1] text-[#065F46]',
  },
  SAH_SEBELUM_CABUT: {
    label: 'SAH_SEBELUM_CABUT',
    badgeClass: 'bg-[#D97706] text-white',
    boxClass: 'bg-[#FEF3C7] text-[#92400E]',
  },
  MENCURIGAKAN: {
    label: 'MENCURIGAKAN',
    badgeClass: 'bg-[#E05A47] text-white',
    boxClass: 'bg-[#FEE2E2] text-[#991B1B]',
  },
  RUSAK: {
    label: 'RUSAK',
    badgeClass: 'bg-[#E05A47] text-white',
    boxClass: 'bg-[#FEE2E2] text-[#991B1B]',
  },
  TIDAK_DIKENAL: {
    label: 'TIDAK_DIKENAL',
    badgeClass: 'bg-[#52525B] text-white',
    boxClass: 'bg-[#EFECE6] text-[#141416]',
  },
};

/**
 * PortfolioVerifyModal — Memverifikasi tanda tangan digital Ed25519
 * dan hash SHA-256 deliverables melalui `POST /api/v1/portofolio/verifikasi`.
 */
export function PortfolioVerifyModal({
  proofId,
  title,
  deliverableSha256,
}: PortfolioVerifyModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [customSha, setCustomSha] = useState(deliverableSha256);
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    setIsVerifying(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/v1/portofolio/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proofId,
          ...(customSha.trim() ? { deliverableSha256: customSha.trim().toLowerCase() } : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | (VerifyResponse & { detail?: string })
        | null;

      if (!response.ok) {
        setError(data?.detail || 'Gagal menjalankan verifikasi kriptografis.');
        return;
      }

      setResult(data);
    } catch {
      setError('Tidak dapat menghubungi server verifikasi portofolio.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          void handleVerify();
        }}
        className="px-4 py-2 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[12px] font-semibold inline-flex items-center gap-1.5"
      >
        <BadgeCheck className="w-3.5 h-3.5" />
        Verifikasi Keaslian (Ed25519)
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Verifikasi Bukti Portofolio ${title}`}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFFFF] rounded-[28px] max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#141416]/10">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F9D6E]">
                  Platform-Signed Attestation (Ed25519)
                </p>
                <h3 className="font-bold text-[17px] text-[#141416] mt-0.5">{title}</h3>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog verifikasi"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#EFECE6] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor={`sha-${proofId}`}
                className="text-[11.5px] font-semibold text-[#52525B] block mb-1"
              >
                Digest SHA-256 Deliverables (opsional untuk cek silang)
              </label>
              <input
                id={`sha-${proofId}`}
                type="text"
                value={customSha}
                onChange={(e) => setCustomSha(e.target.value)}
                className="w-full neu-inset rounded-xl px-3.5 py-2 text-[11.5px] font-mono outline-none"
              />
            </div>

            {isVerifying && (
              <p className="text-[13px] text-[#52525B]">Memverifikasi tanda tangan Ed25519...</p>
            )}

            {error && (
              <div role="alert" className="p-3 rounded-2xl bg-[#FEE2E2] text-[#E05A47] text-[12.5px]">
                {error}
              </div>
            )}

            {result && (() => {
              const meta =
                AUDIT_STATUS_META[result.auditStatus] ??
                AUDIT_STATUS_META.TIDAK_DIKENAL;
              return (
                <div
                  className={`p-4 rounded-2xl space-y-2 text-[12.5px] ${meta.boxClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold inline-flex items-center gap-1.5">
                      {result.valid ? (
                        <>
                          <ShieldCheck className="w-4 h-4" /> Bukti Valid &amp; Autentik
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="w-4 h-4" /> Verifikasi Gagal ({result.reason})
                        </>
                      )}
                    </p>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="font-mono text-[11.5px]">keyId: {result.keyId}</p>
                  <p>
                    Status Kunci: <strong>{result.keyStatus}</strong>{' '}
                    {result.keyRevoked ? '(Dicabut)' : ''}
                  </p>
                  <p className="font-mono text-[10.5px] break-all">
                    fingerprintSha256: {result.fingerprintSha256}
                  </p>
                  {result.revokedSince && (
                    <p>
                      Batas Waktu Kebocoran (revokedSince):{' '}
                      {new Date(result.revokedSince).toLocaleString('id-ID')}
                    </p>
                  )}
                  {result.signedAt && (
                    <p>
                      Ditandatangani:{' '}
                      {new Date(result.signedAt).toLocaleString('id-ID')}
                    </p>
                  )}
                  <a
                    href="/api/v1/portofolio/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold underline underline-offset-2 pt-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Cek Registri Kunci Publik Platform
                  </a>
                </div>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isVerifying}
                onClick={() => void handleVerify()}
                className="px-4 py-2 rounded-full bg-[#141416] text-[#F7F6F2] text-[12.5px] font-semibold disabled:opacity-50"
              >
                Verifikasi Ulang
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-full bg-[#EFECE6] text-[#141416] text-[12.5px] font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PortfolioVerifyModal;
