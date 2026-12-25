/**
 * File prisma/seed.ts berfungsi sebagai skrip pengisi data awal (database seeder)
 * yang bersifat idempoten untuk mengisi PostgreSQL dengan akun uji (Admin, Klien,
 * Mahasiswa), saldo dompet, katalog jasa (termasuk 30 layanan sintetis uji performa
 * perf-seed-01 s.d. perf-seed-30), papan proyek, riwayat transaksi escrow, dan kunci
 * publik Ed25519 untuk kebutuhan pengembangan serta pengujian.
 * Acuan: docs/arsitektur.md & docs/kebutuhan.md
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

  // 6. Katalog Jasa Tambahan Sintetis untuk Uji Performa Modul 14 (perf-seed-01 s.d. perf-seed-30)
  // Menggunakan timestamp historis (Desember 2025) agar tidak menggeser urutan data patokan tes (seed-service-001)
  const perfSeedTemplates: Array<{
    title: string;
    category: string;
    description: string;
    basePriceIdr: number;
    baseDays: number;
  }> = [
    {
      title: 'Pembuatan Website Profil UMKM & Katalog Produk Next.js',
      category: 'Web Development',
      description: 'Pengembangan website profil usaha responsif dengan SEO dasar, formulir kontak, dan performa tinggi.',
      basePriceIdr: 450_000,
      baseDays: 5,
    },
    {
      title: 'Audit Aksesibilitas WCAG & Optimasi Desain UI Mobile',
      category: 'UI/UX Design',
      description: 'Evaluasi kontras warna, navigasi keyboard, dan perbaikan prototype Figma untuk aplikasi mobile.',
      basePriceIdr: 300_000,
      baseDays: 4,
    },
    {
      title: 'Pengembangan Aplikasi Pencatat Keuangan Kampus Flutter',
      category: 'Mobile Apps',
      description: 'Pembuatan prototipe aplikasi lintas platform Android/iOS dengan penyimpanan lokal dan grafik pengeluaran.',
      basePriceIdr: 750_000,
      baseDays: 7,
    },
    {
      title: 'Pembersihan Data Survei & Visualisasi Dashboard Interaktif',
      category: 'Data & AI',
      description: 'Olah data kuesioner riset pasar UMKM menggunakan Python dan penyusunan grafik ringkasan eksekutif.',
      basePriceIdr: 350_000,
      baseDays: 3,
    },
    {
      title: 'Desain Identitas Visual & Paket Feed Instagram Organisasi',
      category: 'Graphic Design',
      description: 'Pembuatan template konten media sosial konsisten, panduan palet warna, dan poster kegiatan kampus.',
      basePriceIdr: 200_000,
      baseDays: 3,
    },
    {
      title: 'Penulisan Artikel Blog Teknologi & Penerjemahan EN-ID',
      category: 'Writing & Translation',
      description: 'Penyusunan artikel informatif terstruktur untuk blog perusahaan serta terjemahan dokumen produk.',
      basePriceIdr: 150_000,
      baseDays: 2,
    },
    {
      title: 'Penyuntingan Video Profil Acara & Podcast Kampus',
      category: 'Video & Audio',
      description: 'Editing video dokumentasi seminar, color grading dasar, penambahan subtitle, dan pembersihan audio.',
      basePriceIdr: 250_000,
      baseDays: 4,
    },
    {
      title: 'Integrasi REST API & Halaman Admin Dashboard React',
      category: 'Web Development',
      description: 'Implementasi antarmuka panel admin terstruktur dengan tabel filter, validasi form, dan ekspor CSV.',
      basePriceIdr: 650_000,
      baseDays: 6,
    },
    {
      title: 'Redesign Alur Checkout & Wireframe Aplikasi E-Commerce',
      category: 'UI/UX Design',
      description: 'Perancangan ulang alur keranjang hingga pembayaran agar lebih ringkas dan mudah digunakan di ponsel.',
      basePriceIdr: 400_000,
      baseDays: 5,
    },
    {
      title: 'Aplikasi Presensi Kegiatan UKM Berbasis QR React Native',
      category: 'Mobile Apps',
      description: 'Pembuatan fitur pemindaian QR kehadiran panitia dan peserta acara lengkap dengan rekap harian.',
      basePriceIdr: 800_000,
      baseDays: 8,
    },
    {
      title: 'Analisis Sentimen Ulasan Produk & Pelaporan Ringkas',
      category: 'Data & AI',
      description: 'Klasifikasi komentar pelanggan marketplace untuk memetakan keluhan utama dan peluang perbaikan produk.',
      basePriceIdr: 500_000,
      baseDays: 5,
    },
    {
      title: 'Desain Kemasan Produk Makanan & Label Stiker UMKM',
      category: 'Graphic Design',
      description: 'Perancangan tata letak kemasan siap cetak resolusi tinggi dengan panduan ukuran die-cut.',
      basePriceIdr: 275_000,
      baseDays: 4,
    },
    {
      title: 'Penyusunan Salinan Landing Page & Mikro-Kopi Aplikasi',
      category: 'Writing & Translation',
      description: 'Penulisan teks CTA, judul utama, dan pesan galat ramah pengguna untuk produk digital rintisan.',
      basePriceIdr: 180_000,
      baseDays: 3,
    },
    {
      title: 'Produksi Motion Graphics Bumper & Intro Kanal YouTube',
      category: 'Video & Audio',
      description: 'Pembuatan animasi logo pembuka dan penutup berdurasi 10-15 detik dengan format 1080p 60fps.',
      basePriceIdr: 320_000,
      baseDays: 4,
    },
    {
      title: 'Pembuatan Sistem Booking Ruangan & Kalender Web',
      category: 'Web Development',
      description: 'Aplikasi web penjadwalan peminjaman studio atau ruang rapat dengan pencegahan bentrok jadwal.',
      basePriceIdr: 700_000,
      baseDays: 7,
    },
  ];

  // Jumlah total layanan tambahan performa yang di-seed (minimal 30 layanan)
  const perfSeedTotal = 30;

  // Iterasi 1 s.d. 30 secara deterministik agar proses seeding selalu idempoten
  for (let i = 1; i <= perfSeedTotal; i += 1) {
    // Nomor urut dua digit (01 s.d. 30) untuk slug dan ID deterministik
    const numStr = String(i).padStart(2, '0');
    const slug = `perf-seed-${numStr}`;
    const serviceId = `seed-service-perf-${numStr}`;
    const template = perfSeedTemplates[(i - 1) % perfSeedTemplates.length];
    const batchLabel = i <= 15 ? 'Seri A' : 'Seri B';
    const historicalCreatedAt = new Date(Date.UTC(2025, 11, 1, 0, i, 0));
    const priceStep = i <= 15 ? 0 : 50_000;
    const basicPrice = template.basePriceIdr + priceStep;

    await prisma.service.upsert({
      where: { slug },
      update: {
        providerId: studentRecord.id,
        title: `${template.title} (${batchLabel} #${numStr})`,
        category: template.category,
        description: template.description,
        status: 'ACTIVE',
        createdAt: historicalCreatedAt,
      },
      create: {
        id: serviceId,
        providerId: studentRecord.id,
        title: `${template.title} (${batchLabel} #${numStr})`,
        slug,
        category: template.category,
        description: template.description,
        status: 'ACTIVE',
        createdAt: historicalCreatedAt,
      },
    });

    // Daftar 3 paket berjenjang (BASIC, STANDARD, PREMIUM) untuk setiap layanan sintetis
    const perfPackages = [
      {
        id: `seed-pkg-perf-${numStr}-basic`,
        tier: 'BASIC' as const,
        name: 'Paket Dasar',
        description: 'Lingkup pengerjaan inti sesuai kebutuhan standar dengan 2 kali revisi.',
        priceIdr: basicPrice,
        deliveryDays: template.baseDays,
        maxRevisions: 2,
      },
      {
        id: `seed-pkg-perf-${numStr}-standard`,
        tier: 'STANDARD' as const,
        name: 'Paket Standar',
        description: 'Lingkup pengerjaan menengah beserta dokumentasi aset dan 3 kali revisi.',
        priceIdr: Math.round(basicPrice * 1.75),
        deliveryDays: template.baseDays + 3,
        maxRevisions: 3,
      },
      {
        id: `seed-pkg-perf-${numStr}-premium`,
        tier: 'PREMIUM' as const,
        name: 'Paket Lengkap',
        description: 'Lingkup pengerjaan menyeluruh dengan prioritas dukungan dan 5 kali revisi.',
        priceIdr: Math.round(basicPrice * 2.8),
        deliveryDays: template.baseDays + 6,
        maxRevisions: 5,
      },
    ];

    for (const pkg of perfPackages) {
      await prisma.servicePackage.upsert({
        where: {
          serviceId_tier: {
            serviceId,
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
          serviceId,
          tier: pkg.tier,
          name: pkg.name,
          description: pkg.description,
          priceIdr: pkg.priceIdr,
          deliveryDays: pkg.deliveryDays,
          maxRevisions: pkg.maxRevisions,
        },
      });
    }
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
