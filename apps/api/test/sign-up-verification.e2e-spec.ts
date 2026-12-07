import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { SignJWT } from 'jose';
import request, { type Response } from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { PrismaService } from '../src/database/index.js';
import { SmtpClient } from '../src/mail/clients/smtp.client.js';
import { VERIFICATION_EMAIL_SUBJECT } from '../src/mail/constants/mail.constants.js';
import { SmtpCapture } from './support/smtp-capture.js';

const PASSWORD = 'correct-horse-battery-staple';
const SESSION_COOKIE = /^better-auth\.session_token=/;

function cookiesOf(response: Response): string[] {
  return ([] as string[]).concat(response.headers['set-cookie'] ?? []);
}

function signWithOtherSecret(email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode('not-the-server-secret-of-32-bytes!!'));
}

function unsigned(email: string): string {
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'none' })}.${part({ email })}.`;
}

function withoutCallback(path: string): string {
  const url = new URL(path, 'http://api.test');
  url.searchParams.delete('callbackURL');
  return `${url.pathname}${url.search}`;
}

// The cases share one account and run in order: sign-up, refused sign-in,
// click on the link, then the same link again.
describe('sign-up email verification (e2e)', () => {
  let app: NestExpressApplication;
  const smtp = new SmtpCapture();
  const email = `${randomUUID()}@example.test`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SmtpClient)
      .useValue(smtp)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.get(PrismaService).user.deleteMany({ where: { email } });
    await app.close();
  });

  it('creates the account without a session and emails a verification link', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Verification test', email, password: PASSWORD })
      .expect(200);

    expect(response.body).toMatchObject({
      token: null,
      user: { email, emailVerified: false },
    });
    expect(cookiesOf(response)).not.toContainEqual(
      expect.stringMatching(SESSION_COOKIE),
    );
    await expect(smtp.lastTo(email)).resolves.toMatchObject({
      subject: VERIFICATION_EMAIL_SUBJECT,
    });
    await expect(smtp.verificationPath(email)).resolves.toMatch(
      /^\/api\/auth\/verify-email\?token=/,
    );
  });

  it('refuses the sign-in while the email is not verified', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email, password: PASSWORD })
      .expect(403);

    expect(response.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(cookiesOf(response)).not.toContainEqual(
      expect.stringMatching(SESSION_COOKIE),
    );
  });

  it('verifies the email from the link, then the sign-in succeeds', async () => {
    const server = app.getHttpServer();

    await request(server)
      .get(await smtp.verificationPath(email))
      .expect(302)
      .expect('Location', '/');
    await expect(
      app.get(PrismaService).user.findUniqueOrThrow({ where: { email } }),
    ).resolves.toMatchObject({ emailVerified: true });

    const signIn = await request(server)
      .post('/api/auth/sign-in/email')
      .send({ email, password: PASSWORD })
      .expect(200);
    expect(cookiesOf(signIn)).toContainEqual(
      expect.stringMatching(SESSION_COOKIE),
    );
  });

  it('refuses a link that was already used', async () => {
    const server = app.getHttpServer();
    const path = await smtp.verificationPath(email);

    await request(server)
      .get(path)
      .expect(302)
      .expect('Location', '/?error=EMAIL_ALREADY_VERIFIED');
    const response = await request(server)
      .get(withoutCallback(path))
      .expect(401);
    expect(response.body).toMatchObject({ code: 'EMAIL_ALREADY_VERIFIED' });
  });

  // A different answer would tell anyone which emails have a verified account.
  it('answers a forged link for a verified email like any invalid link', async () => {
    const server = app.getHttpServer();

    for (const token of [await signWithOtherSecret(email), unsigned(email)]) {
      await request(server)
        .get(`/api/auth/verify-email?token=${token}&callbackURL=%2F`)
        .expect(302)
        .expect('Location', '/?error=INVALID_TOKEN');
      const response = await request(server)
        .get(`/api/auth/verify-email?token=${token}`)
        .expect(401);
      expect(response.body).toMatchObject({ code: 'INVALID_TOKEN' });
    }
  });

  it('refuses an invalid link', async () => {
    const server = app.getHttpServer();

    await request(server)
      .get('/api/auth/verify-email?token=not-a-token&callbackURL=%2F')
      .expect(302)
      .expect('Location', '/?error=INVALID_TOKEN');
    const response = await request(server)
      .get('/api/auth/verify-email?token=not-a-token')
      .expect(401);
    expect(response.body).toMatchObject({ code: 'INVALID_TOKEN' });
  });
});
