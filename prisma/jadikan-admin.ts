import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '../generated/prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not defined');
}

// Skrip CLI standalone: tidak mengimpor lib/db.ts karena lib/db.ts memuat `import "server-only"`.
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const VALID_ROLES = [UserRole.USER, UserRole.ADMIN] as const;

function isValidRole(value: string): value is UserRole {
  return (VALID_ROLES as readonly string[]).includes(value);
}

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const roleArg = (process.argv[3]?.trim().toUpperCase() ?? UserRole.ADMIN) as string;

  if (!email) {
    console.error('Penggunaan: npx tsx prisma/jadikan-admin.ts <email> [USER|ADMIN]');
    process.exit(1);
  }

  if (!isValidRole(roleArg)) {
    console.error(`Peran tidak valid: "${roleArg}". Hanya diizinkan: USER | ADMIN`);
    process.exit(1);
  }

  const updated = await prisma.user.update({
    where: { email },
    data: { role: roleArg },
    select: { email: true, role: true },
  });

  console.log(`Peran diperbarui (idempoten): ${updated.email} -> ${updated.role}`);
}

main()
  .catch((e) => {
    console.error('Gagal memperbarui peran pengguna:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
