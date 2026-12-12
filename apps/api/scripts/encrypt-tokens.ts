import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { symmetricEncrypt } from 'better-auth/crypto';
import { PrismaClient } from '@generated/prisma/client.ts';
import { readAuthSecret } from '@/auth/services/helpers/auth-secret.helper.ts';
import { isEncryptedOAuthToken } from '@/auth/services/helpers/oauth-token.helper.ts';

// Encrypts the service tokens written in clear before encryptOAuthTokens was
// on, the way Better Auth does. Safe to run again.
const ENCRYPTED_FIELDS = ['accessToken', 'refreshToken'] as const;

if (process.env.BETTER_AUTH_SECRETS) {
  console.error('Versioned BETTER_AUTH_SECRETS are not supported yet.');
  process.exit(1);
}
const key = readAuthSecret(process.env.BETTER_AUTH_SECRET);
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function encryptClearTokens(): Promise<void> {
  const accounts = await prisma.account.findMany({
    where: {
      OR: ENCRYPTED_FIELDS.map((field) => ({ [field]: { not: null } })),
    },
    select: { id: true, accessToken: true, refreshToken: true },
  });
  let encrypted = 0;
  let skipped = 0;
  for (const account of accounts) {
    const data: Partial<Record<(typeof ENCRYPTED_FIELDS)[number], string>> = {};
    for (const field of ENCRYPTED_FIELDS) {
      const value = account[field];
      if (value && !isEncryptedOAuthToken(value)) {
        data[field] = await symmetricEncrypt({ key, data: value });
      }
    }
    if (Object.keys(data).length === 0) continue;
    // Written only if Better Auth did not change the row meanwhile.
    const { count } = await prisma.account.updateMany({
      where: account,
      data,
    });
    if (count === 1) encrypted += 1;
    else skipped += 1;
  }
  console.log(
    `encrypted ${encrypted} rows, skipped ${skipped} changed meanwhile`,
  );
}

try {
  await encryptClearTokens();
} finally {
  await prisma.$disconnect();
}
