import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { setupApiDocs } from '@/app.docs.ts';
import { AppModule } from '@/app.module.ts';
import { PrismaService } from '@/database/index.ts';

export const TEST_PASSWORD = 'correct-horse-battery-staple';

// The app as main.ts builds it: no Nest body parser, AuthModule adds its own.
export async function createAuthTestApp(): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    bodyParser: false,
  });
  setupApiDocs(app);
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
