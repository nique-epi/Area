import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import { setupApiDocs } from './app.docs.js';
import { AUTH, AUTH_ROUTES, type Auth, forwardClientIp } from './auth/index.js';

// Better Auth reads the raw request stream, so it is mounted before the body
// parsers. The app must be created with `bodyParser: false`.
// Its routes keep the library's RPC-style paths (/sign-in/email, /sign-out):
// a recorded deviation from the REST rule, which covers only our controllers.
export function setupApp(app: NestExpressApplication): void {
  const auth = app.get<Auth>(AUTH);
  app
    .getHttpAdapter()
    .getInstance()
    .all(AUTH_ROUTES, forwardClientIp, toNodeHandler(auth));
  app.useBodyParser('json');
  app.useBodyParser('urlencoded', { extended: true });
  setupApiDocs(app);
}
