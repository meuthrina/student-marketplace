import React from 'react';
import type { Metadata } from 'next';
import { HeroSection } from '@/components/features/home/HeroSection';
import { HomeClientCatalog } from '@/components/features/home/HomeClientCatalog';
import { listServices } from '@/lib/dal/jasa';
import { listProjects } from '@/lib/dal/proyek';

export const metadata: Metadata = {
  title: 'Studance — Marketplace Talenta & Jasa Mahasiswa Terverifikasi',
  description:
    'Platform dual-mechanism marketplace (Katalog Jasa & Papan Proyek) khusus mahasiswa aktif terverifikasi (.ac.id / KTM) dengan Proteksi Dana dan portofolio Ed25519.',
};


export default async function HomePage() {
  const [servicesResult, projectsResult] = await Promise.all([
    listServices({ page: 1, limit: 6 }).catch(() => ({ data: [], meta: { page: 1, limit: 6, totalItems: 0, totalPages: 1 } })),
    listProjects({ page: 1, limit: 6 }).catch(() => ({ data: [], meta: { page: 1, limit: 6, totalItems: 0, totalPages: 1 } })),
  ]);

  const services = servicesResult.data.map((s) => ({
    id: s.id,
    title: s.title,
    category: s.category,
    startingPriceIdr: s.startingPriceIdr,
    providerName: s.providerName,
    providerCampus: s.providerCampus,
    providerAvailable: s.providerAvailable,
  }));

  const projects = projectsResult.data.map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    budgetIdr: p.budgetIdr,
    deadlineAt: p.deadlineAt.toISOString(),
    visibility: p.visibility,
    targetCampusDomain: p.targetCampusDomain,
    clientName: p.clientName,
    proposalCount: p.proposalCount,
    depositStatus: p.depositStatus,
  }));

  return (
    <div className="space-y-8 pb-20">
      <HeroSection />
      <HomeClientCatalog services={services} projects={projects} />
    </div>
  );
}

export const instant = false;
