import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { CLIENT_IP_HEADER, SIGN_IN_RATE_LIMIT } from '../src/auth/index.ts';
import { PrismaService } from '../src/database/index.ts';
import {
  TEST_PASSWORD,
  createAuthTestApp,
  deleteUser,
  signUpUser,
  uniqueEmail,
} from './test-helpers/auth-app.test-helper.ts';

const WRONG_PASSWORD = 'wrong-horse-battery-staple';
const SPOOFED_IP = '203.0.113.7';

describe('sign-in rate limit (e2e)', () => {
  let app: NestExpressApplication;
  const email = uniqueEmail();

  const signIn = (password: string, headers: Record<string, string> = {}) =>
    request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set(headers)
      .send({ email, password });

  beforeAll(async () => {
    app = await createAuthTestApp();
    await signUpUser(app, email);
    // Lets the valid sign-in through whether or not sign-in requires a verified email.
    await app
      .get(PrismaService)
      .user.update({ where: { email }, data: { emailVerified: true } });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await deleteUser(app, email);
    await app.close();
  });

  it('answers 429 past the threshold, then accepts a valid sign-in after the window', async () => {
    for (let attempt = 0; attempt < SIGN_IN_RATE_LIMIT.max; attempt++) {
      await signIn(WRONG_PASSWORD).expect(401);
    }

    const limited = await signIn(TEST_PASSWORD).expect(429);
    const retryAfter = Number(limited.headers['x-retry-after']);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(SIGN_IN_RATE_LIMIT.window);

    // An IP chosen by the client does not open a fresh bucket.
    await signIn(TEST_PASSWORD, {
      [CLIENT_IP_HEADER]: SPOOFED_IP,
      'X-Forwarded-For': SPOOFED_IP,
    }).expect(429);

    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now() + SIGN_IN_RATE_LIMIT.window * 1000,
    });
    await signIn(TEST_PASSWORD).expect(200);
  });
});
