import type { NestExpressApplication } from '@nestjs/platform-express';
import request, { type Response } from 'supertest';
import { SESSION_COOKIE_NAME, SIGN_IN_RATE_LIMIT } from '@/auth/index.ts';
import { PrismaService } from '@/database/index.ts';
import {
  TEST_PASSWORD,
  cookiesOf,
  createAuthTestApp,
  deleteUser,
  signUpUser,
  signUpVerifiedUser,
  uniqueEmail,
} from '@test/test-helpers/auth-app.test-helper.ts';

const WRONG_PASSWORD = 'wrong-horse-battery-staple';
const SHORT_PASSWORD = 'short';
const MALFORMED_EMAIL = 'not-an-email';
const PAST_RATE_LIMIT_WINDOW_MS = (SIGN_IN_RATE_LIMIT.window + 1) * 1000;

type SignUpBody = { user: Record<string, unknown> };

describe('refused sign-up and sign-in (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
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
    cookiesOf(response).some((cookie) =>
      cookie.startsWith(`${SESSION_COOKIE_NAME}=`),
    );

  const passwordHashOf = async (email: string) => {
    const account = await prisma.account.findFirstOrThrow({
      where: { providerId: 'credential', user: { email } },
    });
    return account.password;
  };

  beforeAll(async () => {
    app = await createAuthTestApp();
    prisma = app.get(PrismaService);
    await signUpVerifiedUser(app, verified);
    await signUpUser(app, unverified);
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  beforeEach(() => {
    vi.setSystemTime(Date.now() + PAST_RATE_LIMIT_WINDOW_MS);
  });

  afterAll(async () => {
    vi.useRealTimers();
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

  it('answers a taken email like a new one, and leaves the account as it was', async () => {
    const before = await passwordHashOf(verified);

    const newEmail = uniqueEmail();

    const response = await signUp(verified, WRONG_PASSWORD).expect(200);
    const fresh = await signUp(newEmail, WRONG_PASSWORD).expect(200);
    await deleteUser(app, newEmail);

    const { user } = response.body as SignUpBody;
    const { user: freshUser } = fresh.body as SignUpBody;
    const stored = await prisma.user.findUniqueOrThrow({
      where: { email: verified },
    });
    expect(response.body).toMatchObject({ token: null });
    expect(Object.keys(user).sort()).toEqual(Object.keys(freshUser).sort());
    expect(user).toMatchObject({ name: 'Refused', emailVerified: false });
    expect(user.id).not.toBe(stored.id);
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
