import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { setupApiDocs } from '@/app.docs.ts';
import { AppModule } from '@/app.module.ts';

const DEFAULT_PORT = 8080;

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  bodyParser: false,
});
await setupApiDocs(app);
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? DEFAULT_PORT);
