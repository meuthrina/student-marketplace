/**
 * File prisma/seed.ts berfungsi sebagai skrip pengisi data awal (database seeder)
 * yang bersifat idempoten untuk mengisi PostgreSQL dengan akun uji (Admin, Klien,
 * Mahasiswa), saldo dompet, katalog jasa, papan proyek, riwayat transaksi escrow,
 * dan kunci publik Ed25519 untuk kebutuhan pengembangan serta pengujian.
 */

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { hashPassword } from '../lib/auth/password';
import { generateEd25519KeyPair } from '../lib/crypto/signature';
import { computePublicKeyFingerprint } from '../lib/crypto/key-lifecycle';

// Ambil URL database dari .env dan inisialisasi PrismaClient secara mandiri (di luar Next.js)
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// Kata sandi sintetis khusus pengembangan lokal / pengujian otomatis.
// Dapat di-override melalui environment variable SEED_DEFAULT_PASSWORD.
const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'StudanceDev#2026!';

// Daftar ID deterministik agar proses seeding dapat diulang (idempoten) tanpa duplikasi
const SEED_IDS = {
  adminUser: 'seed-user-admin',
  clientUser: 'seed-user-client',
  studentUser: 'seed-user-student',
  adminAccount: 'seed-acc-admin',
  clientAccount: 'seed-acc-client',
  studentAccount: 'seed-acc-student',
  adminWallet: 'seed-wallet-admin',
  clientWallet: 'seed-wallet-client',
  studentWallet: 'seed-wallet-student',
  service: 'seed-service-001',
  pkgBasic: 'seed-pkg-001-basic',
  pkgStandard: 'seed-pkg-001-standard',
  pkgPremium: 'seed-pkg-001-premium',
  projectPublic: 'seed-proj-001',
  projectCampus: 'seed-proj-002',
  txTopupClient: 'seed-tx-client-topup',
  txHoldPublic: 'seed-tx-proj-001-hold',
  txHoldCampus: 'seed-tx-proj-002-hold',
  signingKeyId: 'studance-ed25519-dev-202612',
} as const;

async function main() {
  console.log('Memulai seeding data sintetis Studance v2 (idempoten)...');

  // 1. Akun Terpadu (1 ADMIN, 1 USER Klien, 1 USER Mahasiswa Terverifikasi)
  // Hash kata sandi secara paralel menggunakan Argon2id sebelum disimpan ke tabel Account
  const [adminPasswordHash, clientPasswordHash, studentPasswordHash] = await Promise.all([
    hashPassword(SEED_PASSWORD),
    hashPassword(SEED_PASSWORD),
    hashPassword(SEED_PASSWORD),
  ]);

  const users = [
    {
      id: SEED_IDS.adminUser,
      accountId: SEED_IDS.adminAccount,
      walletId: SEED_IDS.adminWallet,
      name: 'Admin Studance',
      email: 'admin@studance.local',
      role: 'ADMIN' as const,
      studentStatus: 'UNVERIFIED' as const,
      campusDomain: null,
      campusName: null,
      nim: null,
      isAvailable: false,
      headline: 'Validator, Mediator, dan Moderator Platform',
      bio: 'Akun administrator sintetis untuk pengujian panel /admin.',
      passwordHash: adminPasswordHash,
      activeBalanceIdr: 0,
      heldBalanceIdr: 0,
      refundBalanceIdr: 0,
    },
    {
      id: SEED_IDS.clientUser,
      accountId: SEED_IDS.clientAccount,
      walletId: SEED_IDS.clientWallet,
      name: 'Raka Pratama',
      email: 'klien@studance.local',
      role: 'USER' as const,
      studentStatus: 'UNVERIFIED' as const,
      campusDomain: null,
      campusName: null,
      nim: null,
      isAvailable: false,
      headline: 'Pemilik UMKM & Pemesan Jasa Kampus',
      bio: 'Akun klien sintetis untuk pengujian pemesanan jasa dan papan proyek.',
      passwordHash: clientPasswordHash,
      activeBalanceIdr: 5_000_000,
      heldBalanceIdr: 6_000_000,
      refundBalanceIdr: 0,
    },
    {
      id: SEED_IDS.studentUser,
      accountId: SEED_IDS.studentAccount,
      walletId: SEED_IDS.studentWallet,
      name: 'Nadia Safira',
      email: 'nadia.safira@student.universitaspertamina.ac.id',
      role: 'USER' as const,
      studentStatus: 'VERIFIED' as const,
      campusDomain: 'universitaspertamina.ac.id',
      campusName: 'Universitas Pertamina',
      nim: '105224001',
      isAvailable: true,
      headline: 'UI/UX Designer & Full-Stack Web Developer',
      bio: 'Mahasiswa aktif Ilmu Komputer terverifikasi yang menyediakan jasa desain antarmuka dan pengembangan web.',
      passwordHash: studentPasswordHash,
      activeBalanceIdr: 1_250_000,
      heldBalanceIdr: 0,
      refundBalanceIdr: 0,
    },
  ];

  // Simpan/perbarui setiap data User beserta kredensial login (Account) dan dompet (Wallet)-nya
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        emailVerified: true,
        role: u.role,
        studentStatus: u.studentStatus,
        campusDomain: u.campusDomain,
        campusName: u.campusName,
        nim: u.nim,
        isAvailable: u.isAvailable,
        headline: u.headline,
        bio: u.bio,
      },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        emailVerified: true,
        role: u.role,
        studentStatus: u.studentStatus,
        campusDomain: u.campusDomain,
        campusName: u.campusName,
        nim: u.nim,
        isAvailable: u.isAvailable,
        headline: u.headline,
        bio: u.bio,
      },
    });

    const userRecord = await prisma.user.findUniqueOrThrow({ where: { email: u.email } });

    // Tabel Account dipakai oleh Better Auth untuk menyimpan password hash provider 'credential'
    await prisma.account.upsert({
      where: { id: u.accountId },
      update: {
        userId: userRecord.id,
        accountId: userRecord.id,
        providerId: 'credential',
        password: u.passwordHash,
      },
      create: {
        id: u.accountId,
        userId: userRecord.id,
        accountId: userRecord.id,
        providerId: 'credential',
        password: u.passwordHash,
      },
    });

    // Tabel Wallet menyimpan saldo aktif, saldo tertahan (escrow), dan saldo refund pengguna
    await prisma.wallet.upsert({
      where: { userId: userRecord.id },
      update: {
        activeBalanceIdr: u.activeBalanceIdr,
        heldBalanceIdr: u.heldBalanceIdr,
        refundBalanceIdr: u.refundBalanceIdr,
      },
      create: {
        id: u.walletId,
        userId: userRecord.id,
        activeBalanceIdr: u.activeBalanceIdr,
        heldBalanceIdr: u.heldBalanceIdr,
        refundBalanceIdr: u.refundBalanceIdr,
      },
    });
  }

  const clientRecord = await prisma.user.findUniqueOrThrow({
    where: { email: 'klien@studance.local' },
  });
  const studentRecord = await prisma.user.findUniqueOrThrow({
    where: { email: 'nadia.safira@student.universitaspertamina.ac.id' },
  });
  const clientWallet = await prisma.wallet.findUniqueOrThrow({
    where: { userId: clientRecord.id },
  });

  // 2. Contoh Service + 3 ServicePackage (BASIC / STANDARD / PREMIUM)
  await prisma.service.upsert({
    where: { slug: 'desain-ui-ux-landing-page-dashboard-saas' },
    update: {
      providerId: studentRecord.id,
      title: 'Desain UI/UX Landing Page & Dashboard Web',
      category: 'UI/UX Design',
      description:
        'Pembuatan wireframe, prototype interaktif Figma, dan komponen responsif berstandar aksesibilitas untuk website profil usaha, organisasi, maupun produk digital.',
      status: 'ACTIVE',
    },
    create: {
      id: SEED_IDS.service,
      providerId: studentRecord.id,
      title: 'Desain UI/UX Landing Page & Dashboard Web',
      slug: 'desain-ui-ux-landing-page-dashboard-saas',
      category: 'UI/UX Design',
      description:
        'Pembuatan wireframe, prototype interaktif Figma, dan komponen responsif berstandar aksesibilitas untuk website profil usaha, organisasi, maupun produk digital.',
      status: 'ACTIVE',
    },
  });

  const packages = [
    {
      id: SEED_IDS.pkgBasic,
      tier: 'BASIC' as const,
      name: 'Paket Dasar',
      description: '1 halaman landing page responsif (wireframe + high-fidelity Figma).',
      priceIdr: 350_000,
      deliveryDays: 4,
      maxRevisions: 2,
    },
    {
      id: SEED_IDS.pkgStandard,
      tier: 'STANDARD' as const,
      name: 'Paket Standar',
      description: 'Hingga 4 halaman antarmuka + prototype interaktif dan panduan warna/tipografi.',
      priceIdr: 850_000,
      deliveryDays: 7,
      maxRevisions: 3,
    },
    {
      id: SEED_IDS.pkgPremium,
      tier: 'PREMIUM' as const,
      name: 'Paket Lengkap',
      description: 'Hingga 8 halaman dashboard/web + mini design system & serah terima aset developer.',
      priceIdr: 1_750_000,
      deliveryDays: 12,
      maxRevisions: 5,
    },
  ];

  for (const pkg of packages) {
    await prisma.servicePackage.upsert({
      where: {
        serviceId_tier: {
          serviceId: SEED_IDS.service,
          tier: pkg.tier,
        },
      },
      update: {
        name: pkg.name,
        description: pkg.description,
        priceIdr: pkg.priceIdr,
        deliveryDays: pkg.deliveryDays,
        maxRevisions: pkg.maxRevisions,
      },
      create: {
        id: pkg.id,
        serviceId: SEED_IDS.service,
        tier: pkg.tier,
        name: pkg.name,
        description: pkg.description,
        priceIdr: pkg.priceIdr,
        deliveryDays: pkg.deliveryDays,
        maxRevisions: pkg.maxRevisions,
      },
    });
  }

  // 3. Contoh Project (PUBLIC & CAMPUS_ONLY dengan depositStatus = HELD)
  // Menampilkan simulasi 1 proyek terbuka untuk semua kampus dan 1 proyek khusus mahasiswa Universitas Pertamina
  const projects = [
    {
      id: SEED_IDS.projectPublic,
      title: 'Redesain Website Profil UMKM Kopi Nusantara',
      category: 'Web Development',
      description:
        'Membangun landing page responsif dengan katalog menu, cerita petani kopi, dan formulir pemesanan WhatsApp menggunakan Next.js dan Tailwind CSS.',
      budgetIdr: 2_500_000,
      deadlineAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      visibility: 'PUBLIC' as const,
      targetCampusDomain: null,
      depositAmountIdr: 2_500_000,
      depositStatus: 'HELD' as const,
    },
    {
      id: SEED_IDS.projectCampus,
      title: 'Pengembangan Sistem Inventaris Lab Komputer Kampus',
      category: 'Web Development',
      description:
        'Membangun aplikasi web internal untuk pencatatan peminjaman alat praktikum dan riwayat perawatan perangkat lab bagi teknisi Universitas Pertamina.',
      budgetIdr: 3_500_000,
      deadlineAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      visibility: 'CAMPUS_ONLY' as const,
      targetCampusDomain: 'universitaspertamina.ac.id',
      depositAmountIdr: 3_500_000,
      depositStatus: 'HELD' as const,
    },
  ];

  for (const proj of projects) {
    await prisma.project.upsert({
      where: { id: proj.id },
      update: {
        clientId: clientRecord.id,
        title: proj.title,
        category: proj.category,
        description: proj.description,
        budgetIdr: proj.budgetIdr,
        deadlineAt: proj.deadlineAt,
        visibility: proj.visibility,
        targetCampusDomain: proj.targetCampusDomain,
        status: 'OPEN',
        depositAmountIdr: proj.depositAmountIdr,
        depositStatus: proj.depositStatus,
      },
      create: {
        id: proj.id,
        clientId: clientRecord.id,
        title: proj.title,
        category: proj.category,
        description: proj.description,
        budgetIdr: proj.budgetIdr,
        deadlineAt: proj.deadlineAt,
        visibility: proj.visibility,
        targetCampusDomain: proj.targetCampusDomain,
        status: 'OPEN',
        depositAmountIdr: proj.depositAmountIdr,
        depositStatus: proj.depositStatus,
      },
    });
  }

  // 4. Riwayat WalletTransaction untuk top-up simulasi & penahanan dana proyek
  // Menjaga jejak audit saldo (11 jt top-up - 2.5 jt - 3.5 jt = 5 jt saldo aktif + 6 jt saldo tertahan)
  const transactions = [
    {
      id: SEED_IDS.txTopupClient,
      walletId: clientWallet.id,
      type: 'TOPUP_SIMULATION' as const,
      amountIdr: 11_000_000,
      balanceBeforeIdr: 0,
      balanceAfterIdr: 11_000_000,
      projectId: null,
      note: 'Simulasi top-up saldo awal pengembangan (sintetis)',
    },
    {
      id: SEED_IDS.txHoldPublic,
      walletId: clientWallet.id,
      type: 'PROJECT_DEPOSIT_HOLD' as const,
      amountIdr: 2_500_000,
      balanceBeforeIdr: 11_000_000,
      balanceAfterIdr: 8_500_000,
      projectId: SEED_IDS.projectPublic,
      note: 'Penahanan sementara dana proyek terbuka umum',
    },
    {
      id: SEED_IDS.txHoldCampus,
      walletId: clientWallet.id,
      type: 'PROJECT_DEPOSIT_HOLD' as const,
      amountIdr: 3_500_000,
      balanceBeforeIdr: 8_500_000,
      balanceAfterIdr: 5_000_000,
      projectId: SEED_IDS.projectCampus,
      note: 'Penahanan sementara dana proyek khusus internal kampus',
    },
  ];

  for (const tx of transactions) {
    await prisma.walletTransaction.upsert({
      where: { id: tx.id },
      update: {
        walletId: tx.walletId,
        type: tx.type,
        amountIdr: tx.amountIdr,
        balanceBeforeIdr: tx.balanceBeforeIdr,
        balanceAfterIdr: tx.balanceAfterIdr,
        projectId: tx.projectId,
        actorUserId: clientRecord.id,
        note: tx.note,
      },
      create: {
        id: tx.id,
        walletId: tx.walletId,
        type: tx.type,
        amountIdr: tx.amountIdr,
        balanceBeforeIdr: tx.balanceBeforeIdr,
        balanceAfterIdr: tx.balanceAfterIdr,
        projectId: tx.projectId,
        actorUserId: clientRecord.id,
        note: tx.note,
      },
    });
  }

  // 5. SigningKeyRecord aktif (hanya menyimpan KUNCI PUBLIK Ed25519 sintetis untuk dev/uji)
  // Kunci privat tidak pernah disimpan atau di-hardcode di repositori.
  const existingKey = await prisma.signingKeyRecord.findUnique({
    where: { keyId: SEED_IDS.signingKeyId },
  });

  if (!existingKey) {
    const devKeyPair = generateEd25519KeyPair();
    await prisma.signingKeyRecord.create({
      data: {
        keyId: SEED_IDS.signingKeyId,
        publicKeyPem: devKeyPair.publicKeyPem,
        status: 'ACTIVE',
        fingerprintSha256: computePublicKeyFingerprint(devKeyPair.publicKeyPem),
        isActive: true,
        isRevoked: false,
      },
    });
  } else if (!existingKey.fingerprintSha256) {
    await prisma.signingKeyRecord.update({
      where: { keyId: existingKey.keyId },
      data: {
        status: existingKey.isRevoked
          ? 'REVOKED'
          : existingKey.isActive
            ? 'ACTIVE'
            : 'DEACTIVATED',
        fingerprintSha256: computePublicKeyFingerprint(existingKey.publicKeyPem),
      },
    });
  }

  // Hitung dan tampilkan ringkasan jumlah record di database setelah proses seeding selesai
  const [userCount, serviceCount, projectCount, txCount, keyCount] = await Promise.all([
    prisma.user.count(),
    prisma.service.count(),
    prisma.project.count(),
    prisma.walletTransaction.count(),
    prisma.signingKeyRecord.count(),
  ]);

  console.log('Seeding sintetis selesai!');
  console.log(
    JSON.stringify({
      users: userCount,
      services: serviceCount,
      projects: projectCount,
      walletTransactions: txCount,
      signingKeys: keyCount,
    })
  );
}

// Jalankan fungsi utama dan pastikan koneksi database selalu ditutup di blok finally
main()
  .catch((error) => {
    console.error('Galat saat menjalankan seed sintetis:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
