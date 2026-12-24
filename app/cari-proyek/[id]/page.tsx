import React from 'react';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { getProjectById } from '@/lib/dal/proyek';
import { requireSession } from '@/lib/auth/guards';
import { ProjectDetailClient } from '@/components/features/projects/ProjectDetailClient';

export const metadata: Metadata = {
  title: 'Detail Proyek | Studance',
};


export default async function DetailProyekPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const hdrs = await headers();

  let project;
  try {
    project = await getProjectById(id, hdrs);
  } catch {
    notFound();
  }

  let currentUser: {
    userId: string;
    role: 'USER' | 'ADMIN';
    studentStatus: string;
    campusDomain: string | null;
  } | null = null;
  try {
    const s = await requireSession(hdrs);
    currentUser = {
      userId: s.userId,
      role: s.role,
      studentStatus: s.studentStatus,
      campusDomain: s.campusDomain,
    };
  } catch {
    currentUser = null;
  }

  const rawProposals = 'proposals' in project && Array.isArray(project.proposals)
    ? project.proposals
    : [];

  return (
    <ProjectDetailClient
      project={{
        id: project.id,
        clientId: project.clientId,
        clientName: project.clientName,
        title: project.title,
        category: project.category,
        description: project.description,
        budgetIdr: project.budgetIdr,
        deadlineAt: project.deadlineAt.toISOString(),
        visibility: project.visibility,
        targetCampusDomain: project.targetCampusDomain,
        status: project.status,
        depositStatus: project.depositStatus,
        proposalCount: project.proposalCount,
      }}
      proposals={rawProposals.map((p) => ({
        id: p.id,
        studentId: p.studentId,
        studentName: p.studentName,
        studentCampus: p.studentCampus,
        status: p.status,
        keyVersion: p.keyVersion,
        createdAt: p.createdAt.toISOString(),
        decrypted: p.decrypted,
      }))}
      currentUser={currentUser}
    />
  );
}

export const instant = false;
