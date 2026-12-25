/**
 * File scripts/median-lh.mjs berfungsi sebagai skrip pengolah hasil audit Lighthouse CLI
 * untuk menghitung nilai median (bukan rata-rata) dari beberapa ulangan laporan JSON
 * (`<awalan>-*.report.json`), termasuk skor performa, LCP, TBT, TTFB, CLS, dan elemen LCP.
 * Acuan: docs/arsitektur.md & docs/praktikum/perf/kondisi-uji.md
 */

import fs from 'node:fs';
import path from 'node:path';

// Ambil argumen CLI: folder target laporan dan awalan nama berkas (mis. "sebelum")
const [folder, awalan] = process.argv.slice(2);

if (!folder || !awalan) {
  console.error('Penggunaan: node scripts/median-lh.mjs <folder> <awalan>');
  process.exit(1);
}

// Menghitung nilai median dari larik angka yang sudah difilter agar tahan terhadap outlier
function hitungMedian(daftarAngka) {
  // Urutkan salinan angka dari kecil ke besar
  const terurut = [...daftarAngka].sort((a, b) => a - b);
  const tengah = Math.floor(terurut.length / 2);

  if (terurut.length === 0) {
    return null;
  }

  // Jika jumlah ganjil ambil nilai tengah; jika genap ambil rata-rata dua nilai tengah
  return terurut.length % 2 === 1
    ? terurut[tengah]
    : (terurut[tengah - 1] + terurut[tengah]) / 2;
}

// Mengekstrak ringkasan elemen LCP (selector & snippet) dari audit Lighthouse v12/v13
function ekstrakElemenLcp(laporan) {
  // Format Lighthouse v13+: elemen LCP berada pada audit lcp-breakdown-insight (item bertipe "node")
  const breakdownItems = laporan.audits?.['lcp-breakdown-insight']?.details?.items ?? [];
  for (const item of breakdownItems) {
    if (item?.type === 'node') {
      return {
        nodeLabel: item.nodeLabel || '',
        selector: item.selector || '',
        snippet: item.snippet || '',
      };
    }
  }

  // Fallback Lighthouse v12 ke bawah: audit largest-contentful-paint-element
  const legacyItems = laporan.audits?.['largest-contentful-paint-element']?.details?.items ?? [];
  for (const item of legacyItems) {
    const node = item?.node ?? item?.items?.[0]?.node;
    if (node) {
      return {
        nodeLabel: node.nodeLabel || '',
        selector: node.selector || '',
        snippet: node.snippet || '',
      };
    }
  }

  return null;
}

// Cari seluruh berkas laporan JSON yang cocok dengan pola `<awalan>-*.report.json`
const pathFolder = path.resolve(folder);
const daftarBerkas = fs
  .readdirSync(pathFolder)
  .filter((nama) => nama.startsWith(`${awalan}-`) && nama.endsWith('.report.json'))
  .sort();

if (daftarBerkas.length === 0) {
  console.error(`Tidak ditemukan berkas ${awalan}-*.report.json di ${pathFolder}`);
  process.exit(1);
}

// Muat dan parse seluruh berkas laporan JSON menjadi objek
const daftarLaporan = daftarBerkas.map((nama) => {
  const isi = fs.readFileSync(path.join(pathFolder, nama), 'utf8');
  return JSON.parse(isi);
});

// Ekstrak larik metrik utama dari setiap ulangan Lighthouse
const daftarSkor = daftarLaporan.map((l) => Math.round((l.categories?.performance?.score ?? 0) * 100));
const daftarLcp = daftarLaporan.map((l) => l.audits?.['largest-contentful-paint']?.numericValue ?? 0);
const daftarTbt = daftarLaporan.map((l) => l.audits?.['total-blocking-time']?.numericValue ?? 0);
const daftarTtfb = daftarLaporan.map((l) => l.audits?.['server-response-time']?.numericValue ?? 0);
const daftarCls = daftarLaporan.map((l) => l.audits?.['cumulative-layout-shift']?.numericValue ?? 0);

// Tentukan indeks ulangan yang skor LCP-nya paling mendekati median untuk mengambil elemen LCP representatif
const medianLcp = hitungMedian(daftarLcp);
let indeksRepresentatif = 0;
let selisihTerkecil = Number.POSITIVE_INFINITY;

for (let i = 0; i < daftarLcp.length; i += 1) {
  const selisih = Math.abs(daftarLcp[i] - medianLcp);
  if (selisih < selisihTerkecil) {
    selisihTerkecil = selisih;
    indeksRepresentatif = i;
  }
}

// Susun ringkasan hasil median dalam format JSON terstruktur
const hasilMedian = {
  ulangan: daftarLaporan.length,
  lighthouse: daftarLaporan[0]?.lighthouseVersion ?? 'tidak-diketahui',
  url: daftarLaporan[0]?.finalDisplayedUrl ?? daftarLaporan[0]?.requestedUrl ?? '',
  skor: Math.round(hitungMedian(daftarSkor)),
  lcp_ms: Math.round(medianLcp),
  tbt_ms: Math.round(hitungMedian(daftarTbt)),
  ttfb_ms: Math.round(hitungMedian(daftarTtfb)),
  cls: Number(hitungMedian(daftarCls).toFixed(3)),
  lcp_element: ekstrakElemenLcp(daftarLaporan[indeksRepresentatif]),
};

console.log(JSON.stringify(hasilMedian, null, 2));
