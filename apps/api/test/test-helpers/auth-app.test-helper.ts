import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';
import { PrismaService } from '../../src/database/index.js';

export const TEST_PASSWORD = 'correct-horse-battery-staple';

// The app as main.ts builds it: Better Auth mounted before the body parsers.
export async function createAuthTestApp(): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    bodyParser: false,
  });
  setupApp(app);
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
