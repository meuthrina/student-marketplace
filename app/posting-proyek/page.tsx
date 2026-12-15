import CreateProjectPage from '@/app/client/projects/create/page';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Posting Proyek Baru | Studance',
  description:
    'Publikasikan kebutuhan proyek terbuka umum atau khusus internal kampus dan terima proposal tersegel dari mahasiswa aktif terverifikasi.',
};

/**
 * Rute /posting-proyek — Terintegrasi dengan Formulir Penerbitan Proyek (`simpanProyek`)
 */
export default CreateProjectPage;
