import React, { Suspense } from 'react';
import { createHash } from 'node:crypto';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import {
  ProyekSayaClient,
  type SubmittedBidSummary,
} from '@/components/features/projects/ProyekSayaClient';
import type { Project, ProjectScope, ProjectStatus } from '@/types';

export const metadata: Metadata = {
  title: 'Proyek Saya | Studance',
  description:
    'Kelola proyek yang diposting dan pantau proposal tersegel di Studance.',
};

async function ProyekSayaFetcher() {
  await connection();

  let postedProjects: Project[] = [];
  let applications: SubmittedBidSummary[] = [];

  try {
    const dbProjects = await prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        bids: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    postedProjects = dbProjects.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      budget: p.budget,
      deadline: p.deadline.toISOString(),
      scope: (p.isCampusOnly ? 'CAMPUS_SPECIFIC' : 'PUBLIC') as ProjectScope,
      targetCampus: p.campusName || undefined,
      clientId: p.id,
      clientName:
        p.isCampusOnly && p.campusName
          ? `${p.campusName}`
          : 'Klien Studance',
      clientAvatar: '',
      skillTags: p.skills
        ? p.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      status: (p.status as ProjectStatus) || 'OPEN',
      createdAt: p.createdAt.toISOString(),
      isCampusOnly: p.isCampusOnly,
      skills: p.skills
        ? p.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      bidsCount: p.bidsCount || p.bids.length,
    }));

    applications = dbProjects.flatMap((p) =>
      p.bids.map((b) => {
        const digest = createHash('sha256')
          .update(`${b.id}:${b.projectId}:${b.bidAmount}`)
          .digest('hex')
          .slice(0, 24);
        return {
          id: b.id,
          projectId: b.projectId,
          projectTitle: p.title,
          bidAmount: b.bidAmount,
          durationDays: b.durationDays,
          status: b.status,
          receiptPreview: `sha256:${digest}...`,
        };
      })
    );
  } catch (err) {
    console.error('Gagal memuat data Proyek Saya dari PostgreSQL:', err);
  }

  return (
    <ProyekSayaClient
      postedProjects={postedProjects}
      applications={applications}
    />
  );
}

export default function ProyekSayaPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#78716C]">
          Memuat data Proyek Saya dari PostgreSQL...
        </div>
      }
    >
      <ProyekSayaFetcher />
    </Suspense>
  );
}
