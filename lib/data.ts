import { User, Project, Bid } from '@/types';
import { mockProjects, mockCurrentUser, mockBids } from './mockData';
import type { ProyekInput, RegisterInput, PenawaranInput } from './skema';
import type { SessionUser } from './session';

// Menyimpan data tiruan pada globalThis agar persisten saat Fast Refresh
const g = globalThis as unknown as {
  daftarProyek?: Project[];
  daftarPengguna?: User[];
  daftarPenawaran?: Bid[];
};
export const daftarProyek: Project[] = (g.daftarProyek ??= [...mockProjects]);
export const daftarPengguna: User[] = (g.daftarPengguna ??= [
  mockCurrentUser,
  {
    id: 'usr-umum',
    name: 'Raka Pratama',
    email: 'user@gmail.com',
    activeRole: 'CLIENT',
    isVerifiedStudent: false,
    isAdmin: false,
    academicStatus: 'aktif',
    avatarUrl: '',
    bio: 'Pengguna aktif Studance yang mencari bantuan riset, desain presentasi, dan kolaborasi proyek bersama mahasiswa Indonesia.',
    skills: ['Manajemen Proyek', 'Riset Pasar'],
  },
  {
    id: 'usr-mhs',
    name: 'Alya Putri Rahmawati',
    email: 'alya.putri@student.universitaspertamina.ac.id',
    activeRole: 'STUDENT',
    isVerifiedStudent: true,
    isAdmin: false,
    academicStatus: 'aktif',
    campusName: 'Universitas Pertamina',
    campusDomain: 'student.universitaspertamina.ac.id',
    studentId: '105224018',
    major: 'Ilmu Komputer',
    avatarUrl: '',
    bio: 'Mahasiswa aktif Ilmu Komputer Universitas Pertamina. Berpengalaman di pengolahan data, desain presentasi, dan pengembangan antarmuka web modern.',
    skills: ['UI/UX Design', 'Olah Data Python', 'Slide Pitch Deck', 'Web Frontend'],
  },
  {
    id: 'usr-admin',
    name: 'Admin Studance',
    email: 'admin@studance.id',
    activeRole: 'ADMIN',
    isVerifiedStudent: false,
    isAdmin: true,
    academicStatus: 'aktif',
    campusName: 'Studance HQ',
    studentId: 'ADM-001',
    major: 'Trust & Safety',
    avatarUrl: '',
    bio: 'Administrator sistem Studance untuk moderasi verifikasi .ac.id, keamanan Escrow, dan mediasi sengketa.',
    skills: ['Moderasi', 'Escrow Audit'],
  },
  {
    id: 'usr-demo-student',
    name: 'Nadia Putri',
    email: 'nadia.putri@student.universitaspertamina.ac.id',
    activeRole: 'STUDENT',
    isVerifiedStudent: true,
    academicStatus: 'aktif',
    campusName: 'Universitas Pertamina',
    campusDomain: 'student.universitaspertamina.ac.id',
    studentId: '105224099',
    major: 'Ilmu Komputer',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    skills: ['UI/UX', 'Figma', 'React'],
  },
  {
    id: 'usr-demo-client',
    name: 'Panitia Klien Demo',
    email: 'klien@pertamina.ac.id',
    activeRole: 'CLIENT',
    isVerifiedStudent: false,
    academicStatus: 'aktif',
    campusName: 'Universitas Pertamina',
    campusDomain: 'student.universitaspertamina.ac.id',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    skills: ['Project Management'],
  },
]);
export const daftarPenawaran: Bid[] = (g.daftarPenawaran ??= [...mockBids]);

/**
 * Validasi Semantik: Memeriksa apakah judul proyek sudah pernah diterbitkan
 */
export function judulProyekSudahAda(judul: string, clientEmail?: string): boolean {
  void clientEmail;
  const judulNormal = judul.trim().toLowerCase();
  return mockProjects.some(
    (p) => p.title.trim().toLowerCase() === judulNormal
  );
}

/**
 * Mutasi Data: Menambahkan proyek baru ke lapisan data tiruan
 */
export function tambahProyek(masukan: ProyekInput, clientEmail: string): Project {
  const idBaru = `prj-${Date.now().toString().slice(-4)}`;
  const skillsArray = masukan.keahlian
    ? masukan.keahlian.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  const isCampus = Boolean(masukan.isCampusOnly);
  const targetKampus = isCampus
    ? masukan.campusName || 'Universitas Pertamina'
    : undefined;

  const proyekBaru: Project = {
    id: idBaru,
    title: masukan.judul,
    category: masukan.kategori,
    budget: masukan.anggaran,
    deadline: masukan.tenggatWaktu,
    description: masukan.deskripsi,
    isCampusOnly: isCampus,
    skills: skillsArray,
    scope: isCampus ? 'CAMPUS_SPECIFIC' : 'PUBLIC',
    skillTags: skillsArray.length > 0 ? skillsArray : [masukan.kategori],
    status: 'OPEN',
    clientId: 'cli-001',
    clientName: clientEmail || 'Panitia Kampus',
    clientAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80',
    clientRole: 'Verified Client',
    targetCampus: targetKampus,
    createdAt: new Date().toISOString(),
    bidsCount: 0,
  };

  mockProjects.unshift(proyekBaru);
  if (!daftarProyek.some((p) => p.id === idBaru)) {
    daftarProyek.unshift(proyekBaru);
  }

  return proyekBaru;
}

/**
 * Mutasi Data: Menambahkan proposal penawaran (bidding) baru ke lapisan data tiruan
 */
export function tambahPenawaran(masukan: PenawaranInput, user: SessionUser | User): Bid {
  const idBaru = `bid-${Date.now().toString().slice(-4)}`;
  const namaUser = 'name' in user ? user.name : user.nama;
  const avatarUser = 'avatarUrl' in user ? user.avatarUrl : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

  const penawaranBaru: Bid = {
    id: idBaru,
    projectId: masukan.proyekId,
    studentId: user.id,
    studentName: namaUser,
    studentAvatar: avatarUser,
    isVerifiedStudent: user.isVerifiedStudent ?? true,
    campusName: user.campusName || 'Universitas Pertamina',
    bidAmount: masukan.nominalPenawaran,
    estimatedDays: masukan.durasiHari,
    proposalMessage: masukan.pesanProposal,
    attachmentUrl: masukan.portofolioUrl || undefined,
    status: 'PENDING',
    createdAt: new Date().toISOString().split('T')[0],
  };

  mockBids.unshift(penawaranBaru);
  if (!daftarPenawaran.some((b) => b.id === idBaru)) {
    daftarPenawaran.unshift(penawaranBaru);
  }

  // Perbarui counter penawaran pada proyek terkait
  const proyek = cariProyek(masukan.proyekId);
  if (proyek) {
    proyek.bidsCount = (proyek.bidsCount || 0) + 1;
  }

  return penawaranBaru;
}

/**
 * Menemukan data proyek berdasarkan ID
 */
export function cariProyek(id: string): Project | undefined {
  return mockProjects.find((p) => p.id === id) || daftarProyek.find((p) => p.id === id);
}

/**
 * Validasi Semantik Pengguna: Memeriksa apakah email sudah terdaftar
 */
export function emailPenggunaSudahAda(email: string): boolean {
  const normal = email.trim().toLowerCase();
  return daftarPengguna.some((u) => u.email.trim().toLowerCase() === normal);
}

/**
 * Mutasi Data: Menambahkan pengguna baru ke penyimpanan data tiruan
 */
export function tambahPengguna(masukan: RegisterInput): User {
  const isKampus = masukan.email.toLowerCase().endsWith('.ac.id');
  const userBaru: User = {
    id: `usr-${Date.now().toString().slice(-4)}`,
    name: masukan.fullName.trim(),
    email: masukan.email.trim().toLowerCase(),
    activeRole: isKampus ? 'STUDENT' : 'CLIENT',
    isVerifiedStudent: isKampus,
    campusName: isKampus ? 'Universitas Pertamina' : undefined,
    campusDomain: isKampus ? 'student.universitaspertamina.ac.id' : undefined,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    skills: [],
  };
  daftarPengguna.unshift(userBaru);
  return userBaru;
}

/**
 * Menemukan data pengguna berdasarkan email
 */
export function cariPengguna(email: string) {
  const emailNorm = email.trim().toLowerCase();
  return daftarPengguna.find((u) => u.email.trim().toLowerCase() === emailNorm);
}
