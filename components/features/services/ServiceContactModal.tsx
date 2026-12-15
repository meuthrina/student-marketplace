'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

export interface ServiceContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceTitle: string;
  studentName: string;
}

export const ServiceContactModal: React.FC<ServiceContactModalProps> = ({
  isOpen,
  onClose,
  serviceTitle,
  studentName,
}) => {
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState(false);

  if (!isOpen) return null;

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryMessage.trim()) return;
    setSuccessNotice(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141416]/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-[440px] neu-surface rounded-[28px] p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between border-b border-[#141416]/8 pb-3">
          <div>
            <h3
              id="contact-modal-title"
              className="font-editorial text-[26px] leading-tight text-[#141416]"
            >
              Tanya {studentName}
            </h3>
            <p className="text-[12.5px] text-[#78716C] mt-0.5 line-clamp-1">
              {serviceTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSuccessNotice(false);
              onClose();
            }}
            className="w-8 h-8 rounded-full hover:bg-[#EFECE6] flex items-center justify-center text-[#52525B]"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {successNotice ? (
          <div className="p-4 rounded-2xl bg-[#E6F7F1] border border-[#0F9D6E]/25 text-[#0F9D6E] text-[13px] space-y-3">
            <p className="font-semibold">
              ✓ Pertanyaan berhasil dikirim ke ruang diskusi penyedia jasa!
            </p>
            <div className="flex gap-2">
              <Link
                href="/chat"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[12.5px] font-semibold text-center"
              >
                Buka Ruang Chat
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSuccessNotice(false);
                  setInquiryMessage('');
                  onClose();
                }}
                className="px-4 py-2.5 rounded-full bg-white text-[#141416] text-[12.5px] font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleContactSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="inquiry-message"
                className="text-[12px] font-semibold text-[#141416] block mb-1"
              >
                Pertanyaan seputar scope atau ketersediaan
              </label>
              <textarea
                id="inquiry-message"
                required
                rows={4}
                value={inquiryMessage}
                onChange={(e) => setInquiryMessage(e.target.value)}
                placeholder="Tanyakan estimasi pengerjaan, format file, atau kriteria tugas..."
                className="w-full resize-none neu-inset rounded-2xl p-3.5 text-[13.5px] text-[#141416] outline-none"
              />
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#141416] text-[#F7F6F2] font-semibold text-[13.5px] hover:bg-[#27272A] transition-colors"
              >
                Kirim Pesan
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-full bg-[#EFECE6] text-[#52525B] font-semibold text-[12.5px] hover:text-[#141416]"
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ServiceContactModal;
