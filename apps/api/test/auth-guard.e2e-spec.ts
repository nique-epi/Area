import { Body, Controller, Get, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import request from 'supertest';
import { AppModule } from '../src/app.module.ts';
import type { Auth } from '../src/auth/index.ts';
import { PrismaService } from '../src/database/index.ts';
import { SmtpClient } from '../src/mail/clients/smtp.client.ts';
import { SmtpCapture } from './support/smtp-capture.ts';
import {
  TEST_PASSWORD,
  deleteUser,
  signUpUser,
  uniqueEmail,
} from './test-helpers/auth-app.test-helper.ts';

const SESSION_COOKIE_NAME = 'better-auth.session_token';

// A route that exists only in this test: it carries no @AllowAnonymous(), so
// the global guard must protect it.
@Controller('guard-probe')
class GuardProbeController {
  @Get()
  read(@Session() session: UserSession<Auth>) {
    return { userId: session.user.id };
  }

  @Post()
  echo(@Body() body: { name: string }) {
    return body;
  }
}

describe('global auth guard (e2e)', () => {
  let app: NestExpressApplication;
  let cookie: string;
  let userId: string;
  const email = uniqueEmail();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [GuardProbeController],
    })
      .overrideProvider(SmtpClient)
      .useValue(new SmtpCapture())
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    await app.init();

    await signUpUser(app, email);
    const user = await app
      .get(PrismaService)
      .user.update({ where: { email }, data: { emailVerified: true } });
    userId = user.id;
    const signIn = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email, password: TEST_PASSWORD })
      .expect(200);
    const setCookies = ([] as string[]).concat(
      signIn.headers['set-cookie'] ?? [],
    );
    cookie = setCookies
      .find((line) => line.startsWith(`${SESSION_COOKIE_NAME}=`))!
      .split(';')[0];
  });

  afterAll(async () => {
    await deleteUser(app, email);
    await app.close();
  });

  it('answers 401 on a protected route without a session cookie', async () => {
    await request(app.getHttpServer()).get('/guard-probe').expect(401);
  });

  it('answers 401 on a protected route with a forged session cookie', async () => {
    await request(app.getHttpServer())
      .get('/guard-probe')
      .set('Cookie', `${SESSION_COOKIE_NAME}=forged.signature`)
      .expect(401);
  });

  it('lets a valid session through and hands the signed-in user to the route', async () => {
    await request(app.getHttpServer())
      .get('/guard-probe')
      .set('Cookie', cookie)
      .expect(200)
      .expect({ userId });
  });

  it('answers GET /health/live without a session, as a public route', async () => {
    await request(app.getHttpServer())
      .get('/health/live')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('parses a JSON body on a route outside Better Auth', async () => {
    await request(app.getHttpServer())
      .post('/guard-probe')
      .set('Cookie', cookie)
      .send({ name: 'probe' })
      .expect(201)
      .expect({ name: 'probe' });
  });

  it('still answers 404 on an unknown route', async () => {
    await request(app.getHttpServer()).get('/unknown').expect(404);
  });

  it('answers 401 with the cookie of a session that was signed out', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/sign-out')
      .set('Cookie', cookie)
      .expect(200);
    await request(app.getHttpServer())
      .get('/guard-probe')
      .set('Cookie', cookie)
      .expect(401);
  });
});
