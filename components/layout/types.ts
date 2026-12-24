/**
 * Interface NavUser mendefinisikan struktur data ringkas pengguna yang sedang login
 * untuk kebutuhan komponen navigasi UI (Navbar/Sidebar), mengatur tampilan identitas,
 * hak akses menu Admin, lencana status verifikasi mahasiswa, serta status ketersediaan
 * menerima pesanan tanpa membocorkan field sensitif ke sisi klien.
 */
export interface NavUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN'; // Penentu tampilnya menu khusus panel /admin
  studentStatus: 'UNVERIFIED' | 'PENDING_VALIDATION' | 'VERIFIED' | 'REJECTED'; // Status verifikasi akademik mahasiswa
  isAvailable: boolean; // Status ketersediaan mahasiswa dalam menerima pesanan jasa
}
