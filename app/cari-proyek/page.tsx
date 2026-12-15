import ProjectsPage from '@/app/projects/(catalog)/page';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cari Proyek & Open Brief | Studance',
  description:
    'Temukan bursa proyek mahasiswa terbuka umum maupun khusus internal kampus dengan Sealed Proposal Vault.',
};

/**
 * Rute /cari-proyek — Terintegrasi langsung dengan Cache Components Katalog Proyek
 */
export default ProjectsPage;
