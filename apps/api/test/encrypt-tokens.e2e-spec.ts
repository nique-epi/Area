import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto';
import { PrismaService } from '@/database/index.ts';

const API_ROOT = new URL('..', import.meta.url).pathname;

function runScript(): string {
  return execFileSync('bun', ['run', 'db:encrypt-tokens'], {
    cwd: API_ROOT,
    env: process.env,
    encoding: 'utf8',
  });
}

describe('db:encrypt-tokens (e2e)', () => {
  const prisma = new PrismaService();
  const key = process.env.BETTER_AUTH_SECRET!;
  const userId = randomUUID();
  const clearId = randomUUID();
  const sealedId = randomUUID();
  let sealed: string;

  beforeAll(async () => {
    sealed = await symmetricEncrypt({ key, data: 'gho_already' });
    await prisma.user.create({
      data: { id: userId, name: 'Tokens', email: `${userId}@example.test` },
    });
    await prisma.account.createMany({
      data: [
        {
          id: clearId,
          accountId: '1',
          providerId: 'github',
          userId,
          accessToken: 'gho_clear',
          refreshToken: 'ghr_clear',
        },
        {
          id: sealedId,
          accountId: '2',
          providerId: 'discord',
          userId,
          accessToken: sealed,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it('encrypts the clear tokens, the way Better Auth reads them back', async () => {
    expect(runScript()).toContain('encrypted 1 rows, skipped 0');

    const clear = await prisma.account.findUniqueOrThrow({
      where: { id: clearId },
    });
    expect(clear.accessToken).not.toContain('gho_clear');
    expect(await symmetricDecrypt({ key, data: clear.accessToken! })).toBe(
      'gho_clear',
    );
    expect(await symmetricDecrypt({ key, data: clear.refreshToken! })).toBe(
      'ghr_clear',
    );
  });

  it('leaves an encrypted token as it was, and finds nothing the second time', async () => {
    expect(runScript()).toContain('encrypted 0 rows');

    const already = await prisma.account.findUniqueOrThrow({
      where: { id: sealedId },
    });
    expect(already.accessToken).toBe(sealed);
  });
});
