import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { CLIENT_IP_HEADER, SIGN_IN_RATE_LIMIT } from '../src/auth/index.js';
import { PrismaService } from '../src/database/index.js';

const PASSWORD = 'correct-horse-battery-staple';
const WRONG_PASSWORD = 'wrong-horse-battery-staple';
const SPOOFED_IP = '203.0.113.7';

describe('sign-in rate limit (e2e)', () => {
  let app: NestExpressApplication;
  const email = `${randomUUID()}@example.test`;

  const signIn = (password: string, headers: Record<string, string> = {}) =>
    request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set(headers)
      .send({ email, password });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    setupApp(app);
    await app.init();

    await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Rate limit test', email, password: PASSWORD })
      .expect(200);
    // Lets the valid sign-in through whether or not sign-in requires a verified email.
    await app
      .get(PrismaService)
      .user.update({ where: { email }, data: { emailVerified: true } });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app.get(PrismaService).user.deleteMany({ where: { email } });
    await app.close();
  });

  it('answers 429 past the threshold, then accepts a valid sign-in after the window', async () => {
    for (let attempt = 0; attempt < SIGN_IN_RATE_LIMIT.max; attempt++) {
      await signIn(WRONG_PASSWORD).expect(401);
    }

    const limited = await signIn(PASSWORD).expect(429);
    const retryAfter = Number(limited.headers['x-retry-after']);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(SIGN_IN_RATE_LIMIT.window);

    // An IP chosen by the client does not open a fresh bucket.
    await signIn(PASSWORD, {
      [CLIENT_IP_HEADER]: SPOOFED_IP,
      'X-Forwarded-For': SPOOFED_IP,
    }).expect(429);

    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now() + SIGN_IN_RATE_LIMIT.window * 1000,
    });
    await signIn(PASSWORD).expect(200);
  });
});
