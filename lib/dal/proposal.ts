/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk modul Proposal Proyek:
 * menangani pengiriman proposal oleh mahasiswa terverifikasi (termasuk filter
 * proyek khusus kampus, pencegahan duplikasi, dan enkripsi AES-256-GCM sebelum
 * disimpan ke database) serta dekripsi terbatas hanya bagi pelamar, pemilik proyek,
 * atau Admin.
 */

// Memastikan operasi database dan kriptografi proposal hanya berjalan di sisi server
import 'server-only';
import { db } from '@/lib/db';
import { requireSession, requireVerifiedStudent } from '@/lib/auth/guards';
import { submitProposalSchema, type SubmitProposalInput } from '@/lib/validations/proposal';
import { validateAndNormalizeProposalInput } from '@/lib/crypto/input-validator';
import { buildProposalAad, openData, sealData } from '@/lib/crypto/symmetric';
import { DalError } from './errors';

// Struktur isi proposal rahasia setelah berhasil didekripsi
export interface DecryptedProposalPayload {
  bidAmountIdr: number;
  durationDays: number;
  strategyPitch: string;
}

// Memproses pengajuan proposal baru dari mahasiswa terverifikasi dan mengenkripsinya sebelum disimpan
export async function submitProposal(
  projectId: string,
  rawInput: SubmitProposalInput,
  requestHeaders?: Headers
) {
  // 1. Pastikan pengirim adalah Mahasiswa Aktif Terverifikasi & validasi bentuk input
  const session = await requireVerifiedStudent(requestHeaders);
  const input = submitProposalSchema.parse(rawInput);

  // 2. Pastikan proyek ada, berstatus OPEN, bukan milik pelamar sendiri, dan belum melewati tenggat
  const project = await db.project.findUnique({
    where: { id: projectId },
  });

  if (!project || project.status !== 'OPEN') {
    throw new DalError(404, 'PROJECT_NOT_OPEN', 'Proyek terbuka tidak ditemukan.');
  }
  if (project.clientId === session.userId) {
    throw new DalError(
      409,
      'SELF_PROPOSAL_FORBIDDEN',
      'Pemilik proyek tidak dapat melamar proyeknya sendiri.'
    );
  }
  if (project.deadlineAt.getTime() <= Date.now()) {
    throw new DalError(409, 'PROJECT_EXPIRED', 'Tenggat waktu proyek telah berakhir.');
  }

  // 3. Penegakan filter Internal Kampus di sisi server (K-04, K-05)
  // Jika proyek berstatus CAMPUS_ONLY, domain kampus mahasiswa wajib sama persis dengan targetCampusDomain
  if (project.visibility === 'CAMPUS_ONLY') {
    const targetDomain = (project.targetCampusDomain ?? '').toLowerCase();
    const studentDomain = (session.campusDomain ?? '').toLowerCase();
    if (!targetDomain || studentDomain !== targetDomain) {
      throw new DalError(
        403,
        'CAMPUS_SCOPE_MISMATCH',
        'Proyek ini khusus bagi mahasiswa terverifikasi dari domain kampus tertentu.'
      );
    }
  }

  // 4. Cegah mahasiswa mengirimkan lebih dari satu proposal untuk proyek yang sama
  const existing = await db.proposal.findUnique({
    where: {
      projectId_studentId: {
        projectId,
        studentId: session.userId,
      },
    },
  });
  if (existing) {
    throw new DalError(
      409,
      'PROPOSAL_ALREADY_SUBMITTED',
      'Anda sudah mengirimkan proposal untuk proyek ini.'
    );
  }

  // 5. Validasi & normalisasi ketat di batas kriptografi (Unicode NFC + strict allowlist)
  const normalized = validateAndNormalizeProposalInput({
    studentId: session.userId,
    proyekId: projectId,
    nominalPenawaran: input.bidAmountIdr,
    durasiHari: input.durationDays,
    pesanProposal: input.strategyPitch,
  });

  // 6. Enkripsi isi proposal dengan AES-256-GCM yang diikat ke AAD (projectId + studentId)
  const aad = buildProposalAad(normalized.proyekId, normalized.studentId);
  const sealed = sealData(
    JSON.stringify(normalized),
    'proposal-encryption',
    aad
  );

  // 7. Simpan hanya paket terenkripsi (ciphertext, nonce, authTag) ke database (tanpa plaintext)
  const proposal = await db.proposal.create({
    data: {
      projectId,
      studentId: session.userId,
      status: 'SUBMITTED',
      ciphertext: sealed.ciphertext,
      nonce: sealed.nonce,
      authTag: sealed.authTag,
      keyVersion: sealed.keyVersion,
      attachmentFileId: input.attachmentFileId ?? null,
    },
    select: {
      id: true,
      projectId: true,
      status: true,
      keyVersion: true,
      createdAt: true,
    },
  });

  return {
    proposalId: proposal.id,
    projectId: proposal.projectId,
    status: proposal.status,
    keyVersion: proposal.keyVersion,
    createdAt: proposal.createdAt,
  };
}

/**
 * Membuka isi proposal terenkripsi (AES-256-GCM) hanya untuk pelamar sendiri,
 * pemilik proyek, atau ADMIN.
 */
export async function getDecryptedProposalById(
  proposalId: string,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);

  const proposal = await db.proposal.findUnique({
    where: { id: proposalId },
    include: {
      project: { select: { id: true, clientId: true, title: true } },
      student: { select: { id: true, name: true, campusName: true } },
    },
  });

  if (!proposal) {
    throw new DalError(404, 'PROPOSAL_NOT_FOUND', 'Proposal tidak ditemukan.');
  }

  // Cek izin akses (Anti-IDOR): hanya mahasiswa pengirim, klien pemilik proyek, atau Admin yang diizinkan
  const isAllowed =
    proposal.studentId === session.userId ||
    proposal.project.clientId === session.userId ||
    session.role === 'ADMIN';

  if (!isAllowed) {
    throw new DalError(403, 'FORBIDDEN', 'Anda tidak memiliki izin membaca proposal ini.');
  }

  // Bangun ulang AAD yang sama dan dekripsi paket proposal dari database
  const aad = buildProposalAad(proposal.projectId, proposal.studentId);
  const plaintext = openData(
    {
      ciphertext: proposal.ciphertext,
      nonce: proposal.nonce,
      authTag: proposal.authTag,
      keyVersion: proposal.keyVersion,
    },
    'proposal-encryption',
    aad
  );

  const parsed = JSON.parse(plaintext.toString('utf-8')) as {
    nominalPenawaran: number;
    durasiHari: number;
    pesanProposal: string;
  };

  const payload: DecryptedProposalPayload = {
    bidAmountIdr: parsed.nominalPenawaran,
    durationDays: parsed.durasiHari,
    strategyPitch: parsed.pesanProposal,
  };

  return {
    id: proposal.id,
    projectId: proposal.projectId,
    projectTitle: proposal.project.title,
    studentId: proposal.studentId,
    studentName: proposal.student.name,
    studentCampus: proposal.student.campusName,
    status: proposal.status,
    keyVersion: proposal.keyVersion,
    attachmentFileId: proposal.attachmentFileId,
    createdAt: proposal.createdAt,
    payload,
  };
}
