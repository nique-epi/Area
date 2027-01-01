import { randomUUID } from 'node:crypto';
import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request, { type Response } from 'supertest';
import { setupCors } from '@/app.cors.ts';
import { setupApiDocs } from '@/app.docs.ts';
import { AppModule } from '@/app.module.ts';
import { SESSION_COOKIE_NAME } from '@/auth/index.ts';
import { PrismaService } from '@/database/index.ts';

export const TEST_PASSWORD = 'correct-horse-battery-staple';

// The app as main.ts builds it: no Nest body parser, AuthModule adds its own.
export async function createAuthTestApp(
  extraImports: Type[] = [],
): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule, ...extraImports],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    bodyParser: false,
  });
  setupCors(app);
  await setupApiDocs(app);
  await app.init();
  return app;
}

export function uniqueEmail(): string {
  return `${randomUUID()}@example.test`;
}

export async function signUpUser(
  app: NestExpressApplication,
  email: string,
  password = TEST_PASSWORD,
): Promise<void> {
  await request(app.getHttpServer())
    .post('/api/auth/sign-up/email')
    .send({ name: 'E2E user', email, password })
    .expect(200);
}

export async function deleteUser(
  app: NestExpressApplication,
  email: string,
): Promise<void> {
  await app.get(PrismaService).user.deleteMany({ where: { email } });
}

export function cookiesOf(response: Response): string[] {
  return ([] as string[]).concat(response.headers['set-cookie'] ?? []);
}

export async function signUpVerifiedUser(
  app: NestExpressApplication,
  email: string,
): Promise<{ id: string }> {
  await signUpUser(app, email);
  return app
    .get(PrismaService)
    .user.update({ where: { email }, data: { emailVerified: true } });
}

/** Signs up a user, marks the email verified, signs in, and gives the session cookie. */
export async function signInVerifiedUser(
  app: NestExpressApplication,
  email: string,
): Promise<{ cookie: string; userId: string }> {
  const user = await signUpVerifiedUser(app, email);
  const signIn = await request(app.getHttpServer())
    .post('/api/auth/sign-in/email')
    .send({ email, password: TEST_PASSWORD })
    .expect(200);
  const cookie = cookiesOf(signIn)
    .find((line) => line.startsWith(`${SESSION_COOKIE_NAME}=`))!
    .split(';')[0];
  return { cookie, userId: user.id };
}
