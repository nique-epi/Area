import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { PrismaService } from '../src/database/index.js';
import { SmtpClient } from '../src/mail/clients/smtp.client.js';
import { SmtpCapture } from './support/smtp-capture.js';

const SESSION_COOKIE_NAME = 'better-auth.session_token';
const PASSWORD = 'correct-horse-battery-staple';

describe('auth (e2e)', () => {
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

    const server = app.getHttpServer();
    await request(server)
      .post('/api/auth/sign-up/email')
      .send({ name: 'Auth test', email, password: PASSWORD })
      .expect(200);
    // Sign-in needs a verified email.
    await request(server)
      .get(await smtp.verificationPath(email))
      .expect(302);
  });

  afterAll(async () => {
    await app.get(PrismaService).user.deleteMany({ where: { email } });
    await app.close();
  });

  // A pre-parsed body is re-serialized by Better Auth, so a valid sign-in
  // passes in either order; only a malformed body tells who read it first.
  it('lets Better Auth read the raw body before the JSON parser', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);
    expect(response.body).toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('signs in with a session cookie, then signs out and the session is refused', async () => {
    const server = app.getHttpServer();

    const signIn = await request(server)
      .post('/api/auth/sign-in/email')
      .send({ email, password: PASSWORD })
      .expect(200);
    const setCookies = ([] as string[]).concat(
      signIn.headers['set-cookie'] ?? [],
    );
    const sessionCookie = setCookies.find((cookie) =>
      cookie.startsWith(`${SESSION_COOKIE_NAME}=`),
    );
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);
    const cookie = sessionCookie!.split(';')[0];

    const before = await request(server)
      .get('/api/auth/get-session')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body).toMatchObject({ user: { email } });

    await request(server)
      .post('/api/auth/sign-out')
      .set('Cookie', cookie)
      .expect(200);

    const after = await request(server)
      .get('/api/auth/get-session')
      .set('Cookie', cookie)
      .expect(200);
    expect(JSON.parse(after.text)).toBeNull();

    // The cookie value is `<token>.<signature>`, URL-encoded.
    const [token] = decodeURIComponent(cookie.split('=')[1]).split('.');
    await expect(
      app.get(PrismaService).session.findUnique({ where: { token } }),
    ).resolves.toBeNull();
  });
});
