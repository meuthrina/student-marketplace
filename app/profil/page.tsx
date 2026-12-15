'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRole } from '@/contexts/RoleContext';
import { mockPortfolios } from '@/lib/mockData';

function getInitials(name = ''): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST'
  );
}

/**
 * ProfilPage (/profil & /profile) — Identitas Akun Terpadu, Sakelar Status Akademik, Edit Bio, & Galeri Sampel Karya
 */
export default function ProfilPage() {
  const {
    isAuthenticated,
    isVerifiedStudent,
    sessionUser,
    academicStatus,
    toggleAcademicStatus,
  } = useRole();

  const [customName, setCustomName] = useState<string | null>(null);
  const [customBio, setCustomBio] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState('');

  if (!isAuthenticated || !sessionUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <p className="font-editorial text-[34px] text-[#141416]">
          Masuk untuk melihat Profil
        </p>
        <Link
          href="/masuk?notice=Silakan+masuk+untuk+mengakses+Profil+Saya."
          className="inline-block px-6 py-3 rounded-full bg-[#141416] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Masuk
        </Link>
      </div>
    );
  }

  const displayName = customName ?? sessionUser.name;
  const displayBio =
    customBio ??
    (isVerifiedStudent
      ? `Mahasiswa aktif ${sessionUser.major || 'Kampus'} ${
          sessionUser.campusName || 'Universitas Pertamina'
        }. Siap berkolaborasi dengan Request Scope & proteksi Escrow.`
      : 'Pengguna aktif Studance untuk kolaborasi jasa dan proyek bersama talenta mahasiswa terverifikasi.');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice('Perubahan informasi profil berhasil disimpan.');
  };

  return (
    <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6">
      {/* Header Identitas & Sakelar Status Akademik */}
      <div className="neu-surface rounded-[28px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center text-[20px] font-bold shrink-0">
            {getInitials(displayName)}
          </div>
          <div>
            <h1 className="font-editorial text-[32px] leading-tight text-[#141416]">
              {displayName}
            </h1>
            <p className="text-[13px] text-[#78716C]">{sessionUser.email}</p>
            {isVerifiedStudent ? (
              <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#0F9D6E] text-[11.5px] font-semibold">
                Mahasiswa Aktif Terverifikasi 🎓 ·{' '}
                {sessionUser.campusName || 'Universitas Pertamina'}
              </span>
            ) : (
              <Link
                href="/verifikasi-mahasiswa"
                className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11.5px] font-semibold hover:bg-[#FDE68A]"
              >
                🎓 Aktivasi Verifikasi Mahasiswa (.ac.id) →
              </Link>
            )}
          </div>
        </div>

        {isVerifiedStudent && (
          <button
            type="button"
            onClick={() => void toggleAcademicStatus()}
            className={`px-4 py-2.5 rounded-full text-[13px] font-semibold self-start sm:self-auto ${
              academicStatus === 'aktif'
                ? 'bg-[#E6F7F1] text-[#0F9D6E]'
                : 'bg-[#FEE2E2] text-[#E05A47]'
            }`}
          >
            {academicStatus === 'aktif'
              ? '🟢 Status: Aktif'
              : '🔴 Status: Sibuk'}
          </button>
        )}
      </div>

      {savedNotice && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 text-[#0F9D6E] text-[13px] font-semibold"
        >
          {savedNotice}
        </div>
      )}

      {/* Edit Informasi Profil */}
      <form
        onSubmit={handleSave}
        className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-4"
      >
        <h2 className="text-[17px] font-semibold text-[#141416]">
          Edit Informasi Profil
        </h2>
        <div>
          <label
            htmlFor="prof-name"
            className="text-[12px] font-semibold text-[#141416] block mb-1"
          >
            Nama Lengkap
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={displayName}
            onChange={(e) => setCustomName(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-[14px] text-[#141416] outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="prof-bio"
            className="text-[12px] font-semibold text-[#141416] block mb-1"
          >
            Bio Singkat
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={displayBio}
            onChange={(e) => setCustomBio(e.target.value)}
            className="w-full neu-inset rounded-2xl p-4 text-[14px] text-[#141416] outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13.5px] font-semibold"
        >
          Simpan Perubahan
        </button>
      </form>

      {/* Galeri Sampel Karya */}
      <div className="neu-surface rounded-[28px] p-6 sm:p-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[17px] font-semibold text-[#141416]">
            Galeri Sampel Karya Terverifikasi
          </h2>
          {isVerifiedStudent && (
            <span className="text-[11.5px] font-semibold text-[#0F9D6E]">
              SHA-256 Verified Work
            </span>
          )}
        </div>

        {isVerifiedStudent ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {mockPortfolios.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-white border border-[#141416]/8 space-y-1.5"
              >
                <span className="text-[11px] font-semibold text-[#0F9D6E]">
                  {p.category} ·{' '}
                  {new Date(p.uploadDate).getFullYear()}
                </span>
                <p className="text-[14.5px] font-semibold text-[#141416]">
                  {p.title}
                </p>
                <p className="text-[12.5px] text-[#52525B] line-clamp-2">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[13.5px] text-[#78716C]">
            Belum ada sampel karya yang diunggah. Verifikasi status mahasiswa
            untuk membangun portofolio terverifikasi kampus.
          </p>
        )}
      </div>
    </div>
  );
}
