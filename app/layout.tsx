/**
 * File app/layout.tsx berfungsi sebagai kerangka induk utama (Root Layout) berbasis
 * Server Component untuk seluruh halaman Next.js App Router Studance: mengatur font
 * global, metadata SEO, pembacaan sesi & atribut profil pengguna secara aman di server
 * dengan deduplikasi React.cache (getInitialNavUser), tautan aksesibilitas WCAG,
 * pemantauan Web Vitals produksi (<WebVitals />), serta tata letak Navbar, konten utama,
 * Footer, dan MobileNav.
 * Acuan: docs/arsitektur.md & docs/kebutuhan.md
 */

import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { Inter, Instrument_Serif } from 'next/font/google';
import { Suspense, cache } from 'react';
import { headers } from 'next/headers';
import { Navbar } from '@/components/layout/Navbar';
import { MobileNav } from '@/components/layout/MobileNav';
import { Footer } from '@/components/layout/Footer';
import { WebVitals } from '@/components/layout/WebVitals';
import type { NavUser } from '@/components/layout/types';
import { auth } from '@/lib/auth/index';
import { db } from '@/lib/db';

// Konfigurasi font sans-serif utama (Inter) sebagai CSS variable `--font-inter`
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

// Konfigurasi font serif dekoratif (Instrument Serif) untuk aksen judul editorial
const instrumentSerif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-editorial',
  display: 'swap',
});

// Konfigurasi metadata SEO global & identitas aplikasi Studance
export const metadata: Metadata = {
  title: 'Studance — Marketplace Talenta & Jasa Mahasiswa Terverifikasi',
  description:
    'Platform marketplace berbasis kampus yang menghubungkan mahasiswa aktif dengan proyek profesional, industri, dan peluang kolaborasi terpercaya.',
  keywords: [
    'Studance',
    'Marketplace Mahasiswa',
    'Freelance Mahasiswa',
    'Universitas Pertamina',
    'Talenta Kampus',
    'Portofolio Terverifikasi',
  ],
  authors: [{ name: 'Iman Dwi Satrio' }],
};

// Pengaturan skala viewport responsif dan warna bilah status browser pada perangkat mobile
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#141416',
};

// Mengambil data profil ringkas pengguna (NavUser) di sisi server dengan React.cache agar dideduplikasi per request
const getInitialNavUser = cache(async (): Promise<NavUser | null> => {
  try {
    const hdrs = await headers();
    const session = await auth.api.getSession({ headers: hdrs });
    if (!session?.user?.id) {
      return null;
    }

    // Ambil atribut terbaru langsung dari DB (hanya field minimal yang dibutuhkan UI navigasi)
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        studentStatus: true,
        isAvailable: true,
      },
    });

    return user ?? null;
  } catch {
    // Kembalikan null secara aman jika sesi tidak valid atau terjadi gangguan sementara
    return null;
  }
});

async function NavbarWithSession() {
  const user = await getInitialNavUser();
  return <Navbar user={user} />;
}

async function MobileNavWithSession() {
  const user = await getInitialNavUser();
  return <MobileNav user={user} />;
}

interface RootLayoutProps {
  children: React.ReactNode;
}

/**
 * RootLayout Component (app/layout.tsx)
 *
 * Server Component induk untuk seluruh halaman Next.js App Router.
 * Membaca sesi awal di server dan meneruskan props minimal ke Navbar & MobileNav
 * tanpa menggunakan RoleContext di sisi klien.
 */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" className={`scroll-smooth ${inter.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-text-primary)] antialiased selection:bg-[var(--color-primary)] selection:text-[var(--color-text-inverse)]">
        {/* Link Aksesibilitas Langsung ke Konten Utama (WCAG 2.2 AA) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-50 px-4 py-2 bg-[var(--color-primary)] text-[var(--color-text-inverse)] font-semibold rounded-[var(--radius-pill)] shadow-lg"
        >
          Lompat ke konten utama
        </a>

        <Suspense fallback={<Navbar user={null} />}>
          <NavbarWithSession />
        </Suspense>

        {/* 2. Main Active Page Content Container */}
        <main id="main-content" className="flex-1 w-full focus:outline-none pb-20 sm:pb-0">
          {children}
        </main>

        {/* 3. Footer Section (Kepercayaan, Navigasi, & Hak Cipta) */}
        <Suspense fallback={null}>
          <Footer />
        </Suspense>

        {/* 4. Mobile Bottom Navigation Bar (Khusus Layar <= 640px) */}
        <Suspense fallback={<MobileNav user={null} />}>
          <MobileNavWithSession />
        </Suspense>

        {/* 5. Pemantauan Web Vitals Produksi (aktif hanya pada NODE_ENV === "production") */}
        <WebVitals />
      </body>
    </html>
  );
}
