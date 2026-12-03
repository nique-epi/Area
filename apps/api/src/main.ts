import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

const DEFAULT_PORT = 8080;

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  bodyParser: false,
});
setupApp(app);
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? DEFAULT_PORT);
