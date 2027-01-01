import type { NestExpressApplication } from '@nestjs/platform-express';
import request, { type Response } from 'supertest';
import { SESSION_COOKIE_NAME, SIGN_IN_RATE_LIMIT } from '@/auth/index.ts';
import { PrismaService } from '@/database/index.ts';
import {
  TEST_PASSWORD,
  createAuthTestApp,
  deleteUser,
  signUpUser,
  uniqueEmail,
} from '@test/test-helpers/auth-app.test-helper.ts';

const WRONG_PASSWORD = 'wrong-horse-battery-staple';
const SHORT_PASSWORD = 'short';
const MALFORMED_EMAIL = 'not-an-email';
const PAST_RATE_LIMIT_WINDOW_MS = (SIGN_IN_RATE_LIMIT.window + 1) * 1000;

describe('refused sign-up and sign-in (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let clock = Date.now();
  const verified = uniqueEmail();
  const unverified = uniqueEmail();

  const signUp = (email: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Refused', email, password });

  const signIn = (email: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email, password });

  const opensSession = (response: Response) =>
    ([] as string[])
      .concat(response.headers['set-cookie'] ?? [])
      .some((cookie) => cookie.startsWith(`${SESSION_COOKIE_NAME}=`));

  const passwordHashOf = async (email: string) => {
    const account = await prisma.account.findFirstOrThrow({
      where: { providerId: 'credential', user: { email } },
    });
    return account.password;
  };

  beforeAll(async () => {
    app = await createAuthTestApp();
    prisma = app.get(PrismaService);
    await signUpUser(app, verified);
    await signUpUser(app, unverified);
    await prisma.user.update({
      where: { email: verified },
      data: { emailVerified: true },
    });
  });

  // Better Auth counts the requests per IP: each case starts in a fresh window.
  beforeEach(() => {
    clock += PAST_RATE_LIMIT_WINDOW_MS;
    vi.useFakeTimers({ toFake: ['Date'], now: clock });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await deleteUser(app, verified);
    await deleteUser(app, unverified);
    await app.close();
  });

  it('refuses a malformed email and creates no account', async () => {
    const response = await signUp(MALFORMED_EMAIL, TEST_PASSWORD).expect(400);

    expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      prisma.user.count({ where: { email: MALFORMED_EMAIL } }),
    ).resolves.toBe(0);
  });

  it('refuses a password that is too short and creates no account', async () => {
    const email = uniqueEmail();

    const response = await signUp(email, SHORT_PASSWORD).expect(400);

    expect(response.body).toMatchObject({ code: 'PASSWORD_TOO_SHORT' });
    await expect(prisma.user.count({ where: { email } })).resolves.toBe(0);
  });

  // A refusal here would tell anyone which emails have an account.
  it('answers a taken email like a new one, and leaves the account as it was', async () => {
    const before = await passwordHashOf(verified);

    const response = await signUp(verified, WRONG_PASSWORD).expect(200);

    expect(response.body).toMatchObject({ token: null });
    expect(opensSession(response)).toBe(false);
    await expect(
      prisma.user.count({ where: { email: verified } }),
    ).resolves.toBe(1);
    await expect(passwordHashOf(verified)).resolves.toBe(before);
  });

  it('refuses a wrong password and an unknown email with the same answer', async () => {
    const wrongPassword = await signIn(verified, WRONG_PASSWORD).expect(401);
    const unknownEmail = await signIn(uniqueEmail(), TEST_PASSWORD).expect(401);

    expect(wrongPassword.body).toMatchObject({
      code: 'INVALID_EMAIL_OR_PASSWORD',
    });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(opensSession(wrongPassword)).toBe(false);
  });

  it('does not tell that an account is unverified to a wrong password', async () => {
    const response = await signIn(unverified, WRONG_PASSWORD).expect(401);

    expect(response.body).toMatchObject({ code: 'INVALID_EMAIL_OR_PASSWORD' });
  });
});
