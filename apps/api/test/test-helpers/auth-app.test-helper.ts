import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { setupApiDocs } from '../../src/app.docs.ts';
import { AppModule } from '../../src/app.module.ts';
import { PrismaService } from '../../src/database/index.ts';
import { SmtpClient } from '../../src/mail/clients/smtp.client.ts';
import { SmtpCapture } from '../support/smtp-capture.ts';

export const TEST_PASSWORD = 'correct-horse-battery-staple';

// The app as main.ts builds it: no Nest body parser, AuthModule adds its own.
// Emails go to the capture, never to the SMTP relay.
export async function createAuthTestApp(
  smtp: SmtpCapture = new SmtpCapture(),
): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(SmtpClient)
    .useValue(smtp)
    .compile();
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
