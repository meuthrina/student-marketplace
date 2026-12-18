import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not defined");
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({ adapter });

const PERAN_VALID = ["PENGGUNA", "MAHASISWA", "ADMIN"] as const;
type Peran = (typeof PERAN_VALID)[number];

function isPeranValid(value: string): value is Peran {
  return (PERAN_VALID as readonly string[]).includes(value);
}

async function main() {
  const email = process.argv[2]?.trim();
  const peranArg = process.argv[3]?.trim() ?? "ADMIN";

  if (!email) {
    console.error("Penggunaan: npx tsx prisma/jadikan-admin.ts <email> [PENGGUNA|MAHASISWA|ADMIN]");
    process.exit(1);
  }

  if (!isPeranValid(peranArg)) {
    console.error(`Peran tidak valid: "${peranArg}". Hanya diizinkan: ${PERAN_VALID.join(" | ")}`);
    process.exit(1);
  }

  const role: Peran = peranArg;

  const updated = await prisma.user.update({
    where: { email },
    data: { role },
    select: { email: true, role: true },
  });

  console.log(`Peran diperbarui: ${updated.email} -> ${updated.role}`);
}

main()
  .catch((e) => {
    console.error("Gagal memperbarui peran pengguna:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
