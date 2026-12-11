import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import {
  SEED_USER,
  SEED_WORKFLOW,
} from '@/database/constants/seed.constants.ts';
import { PrismaService } from '@/database/index.ts';
import { createAuthTestApp } from '@test/test-helpers/auth-app.test-helper.ts';

const run = promisify(execFile);

const runSeed = (env: NodeJS.ProcessEnv = process.env) =>
  run('bun', ['scripts/seed.ts'], { env });

describe('development seed (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const seededRows = () =>
    prisma.user.findMany({
      where: { email: SEED_USER.email },
      include: { accounts: true, workflows: true },
    });

  beforeAll(async () => {
    app = await createAuthTestApp();
    prisma = app.get(PrismaService);
    await runSeed();
  });

  afterAll(async () => {
    await app.close();
  });

  it('writes one user with one password sign-in and one workflow', async () => {
    const [user, ...others] = await seededRows();

    expect(others).toEqual([]);
    expect(user.emailVerified).toBe(true);
    expect(user.accounts).toHaveLength(1);
    expect(user.workflows).toMatchObject([
      { id: SEED_WORKFLOW.id, name: SEED_WORKFLOW.name },
    ]);
  });

  it('creates no duplicate when it runs again', async () => {
    await runSeed();

    const [user, ...others] = await seededRows();

    expect(others).toEqual([]);
    expect(user.accounts).toHaveLength(1);
    expect(user.workflows).toHaveLength(1);
  });

  it('lets the seed user sign in', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email: SEED_USER.email, password: SEED_USER.password })
      .expect(200);

    expect(response.body).toMatchObject({
      user: { email: SEED_USER.email },
    });
  });

  it('refuses to run in production and writes nothing', async () => {
    const [before] = await seededRows();

    await expect(
      runSeed({ ...process.env, NODE_ENV: 'production' }),
    ).rejects.toMatchObject({ code: 1 });

    const [after] = await seededRows();
    expect(after.updatedAt).toEqual(before.updatedAt);
  });

  it('refuses a database that is not local and writes nothing', async () => {
    const [before] = await seededRows();
    const remote = new URL(process.env.DATABASE_URL ?? '');
    remote.hostname = 'database.example.test';

    await expect(
      runSeed({ ...process.env, DATABASE_URL: remote.toString() }),
    ).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('only writes to a database on') as string,
    });

    const [after] = await seededRows();
    expect(after.updatedAt).toEqual(before.updatedAt);
  });

  it('writes to the host it checked when the query string names another one', async () => {
    const [before] = await seededRows();
    const overridden = new URL(process.env.DATABASE_URL ?? '');
    overridden.searchParams.set('host', 'database.example.test');

    await runSeed({ ...process.env, DATABASE_URL: overridden.toString() });

    const [after] = await seededRows();
    expect(after.updatedAt.getTime()).toBeGreaterThan(
      before.updatedAt.getTime(),
    );
  });
});
