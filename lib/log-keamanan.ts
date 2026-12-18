import "server-only";

export type Jenis = "akses_ditolak" | "login_gagal";
export type Nilai = string | number;

const KUNCI_TERLARANG = new Set(["password", "kataSandi", "token", "cookie"]);

function bersihkanNilai(nilai: Nilai): Nilai {
  if (typeof nilai === "string") {
    return nilai.replace(/[\r\n]+/g, " ");
  }
  return nilai;
}

export function catatKejadian(jenis: Jenis, data: Record<string, Nilai>): void {
  const dataAman: Record<string, Nilai> = {};

  for (const [kunci, nilai] of Object.entries(data)) {
    if (KUNCI_TERLARANG.has(kunci)) {
      continue;
    }
    dataAman[kunci] = bersihkanNilai(nilai);
  }

  console.warn(
    JSON.stringify({
      waktu: new Date().toISOString(),
      jenis,
      data: dataAman,
    })
  );
}

export const samarkanEmail = (email: string) =>
  email.replace(/^(.).*@/, "$1***@");
