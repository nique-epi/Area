import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from 'better-auth/crypto';
import { PrismaClient } from '@generated/prisma/client.ts';
import {
  CREDENTIAL_PROVIDER_ID,
  SEED_ACCOUNT_ID,
  SEED_DATABASE_HOSTS,
  SEED_USER,
  SEED_WORKFLOW,
} from '@/database/constants/seed.constants.ts';

if (process.env.NODE_ENV === 'production') {
  console.error('The development seed does not run with NODE_ENV=production.');
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL ?? '';
const database = URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;

if (!database || !SEED_DATABASE_HOSTS.includes(database.hostname)) {
  console.error(
    `The development seed only writes to a database on ${SEED_DATABASE_HOSTS.join(', ')}.`,
  );
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    host: database.hostname,
    port: database.port ? Number(database.port) : undefined,
    user: decodeURIComponent(database.username),
    password: decodeURIComponent(database.password),
    database: decodeURIComponent(database.pathname.slice(1)),
  }),
});

async function seed(): Promise<void> {
  const { name, email } = SEED_USER;
  const password = await hashPassword(SEED_USER.password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email },
      create: { id: SEED_USER.id, name, email, emailVerified: true },
      update: { name, emailVerified: true },
    });
    const credential = {
      userId: user.id,
      providerId: CREDENTIAL_PROVIDER_ID,
      accountId: user.id,
    };
    const account = await tx.account.findFirst({ where: credential });
    await tx.account.upsert({
      where: { id: account?.id ?? SEED_ACCOUNT_ID },
      create: { id: SEED_ACCOUNT_ID, ...credential, password },
      update: { password },
    });
    const workflow = { ...SEED_WORKFLOW, userId: user.id };
    await tx.workflow.upsert({
      where: { id: SEED_WORKFLOW.id },
      create: workflow,
      update: workflow,
    });
  });

  console.log(`Seeded ${email} and the workflow "${SEED_WORKFLOW.name}".`);
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
