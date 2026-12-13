import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Test } from '@nestjs/testing';
import { createApiDocument } from '@/app.docs.ts';
import { AppModule } from '@/app.module.ts';
import { SmtpClient } from '@/mail/clients/smtp.client.ts';

// Read by orval in packages/api-client to generate the web and mobile client.
const OUTPUT_PATH = resolve(
  import.meta.dirname,
  '../../../packages/api-client/openapi.json',
);

// Builds the app without listening: Prisma connects on the first query, so no
// database is needed. The SMTP client is replaced because it refuses to start
// without SMTP settings, and the document does not depend on it.
const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(SmtpClient)
  .useValue({})
  .compile();
const app = moduleRef.createNestApplication({ logger: ['error'] });
await app.init();
const document = await createApiDocument(app);
await app.close();

await writeFile(OUTPUT_PATH, `${JSON.stringify(document, null, 2)}\n`);
console.log(`OpenAPI document written to ${OUTPUT_PATH}`);
