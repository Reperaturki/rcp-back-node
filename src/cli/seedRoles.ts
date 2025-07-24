// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import { Roles } from '../constants/roles';

const prisma = new PrismaClient();

async function main() {
  for (const role of Object.values(Roles)) {
    await prisma.role.upsert({
      where: { name: role },
      update: {},
      create: { name: role },
    });

    console.log(`Role: ${role} added...`);
  }

  console.log('✅ All roles created successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect();
  });
