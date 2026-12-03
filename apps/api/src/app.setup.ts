import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import { AUTH, AUTH_ROUTES, type Auth } from './auth/auth.js';

// Better Auth reads the raw request stream, so it is mounted before the body
// parsers. The app must be created with `bodyParser: false`.
export function setupApp(app: NestExpressApplication): void {
  const auth = app.get<Auth>(AUTH);
  app.getHttpAdapter().getInstance().all(AUTH_ROUTES, toNodeHandler(auth));
  app.useBodyParser('json');
  app.useBodyParser('urlencoded', { extended: true });
}
