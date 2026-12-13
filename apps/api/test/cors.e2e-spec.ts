import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createAuthTestApp } from '@test/test-helpers/auth-app.test-helper.ts';

const WEB_CLIENT = 'http://localhost:8081';
const WORKFLOW_PATH = '/workflows/0b9c1f6e-3c1d-4a53-9d0e-5f6a7b8c9d01';

describe('cross-origin calls of the web client (e2e)', () => {
  const configured = process.env.WEB_CLIENT_URL;
  let app: NestExpressApplication;

  const start = async (webClientUrl: string | undefined) => {
    if (webClientUrl === undefined) delete process.env.WEB_CLIENT_URL;
    else process.env.WEB_CLIENT_URL = webClientUrl;
    app = await createAuthTestApp();
  };
  const preflight = (path: string, method: string, origin = WEB_CLIENT) =>
    request(app.getHttpServer())
      .options(path)
      .set('Origin', origin)
      .set('Access-Control-Request-Method', method)
      .set('Access-Control-Request-Headers', 'content-type');

  afterEach(async () => {
    await app.close();
    if (configured === undefined) delete process.env.WEB_CLIENT_URL;
    else process.env.WEB_CLIENT_URL = configured;
  });

  it('lets the web client send every method of the API with its session cookie', async () => {
    await start(WEB_CLIENT);

    for (const [path, method] of [
      ['/workflows', 'GET'],
      ['/workflows', 'POST'],
      [WORKFLOW_PATH, 'PATCH'],
      [WORKFLOW_PATH, 'DELETE'],
      ['/api/auth/sign-in/email', 'POST'],
    ]) {
      const { status, headers } = await preflight(path, method);

      expect(status).toBe(204);
      expect(headers['access-control-allow-origin']).toBe(WEB_CLIENT);
      expect(headers['access-control-allow-credentials']).toBe('true');
      expect(headers['access-control-allow-headers']).toBe('content-type');
      expect(headers['access-control-allow-methods'].split(',')).toContain(
        method,
      );
    }
  });

  it('lets the web client read the answers, a refusal included', async () => {
    await start(WEB_CLIENT);

    for (const path of ['/about.json', '/workflows', '/api/auth/get-session']) {
      const { headers } = await request(app.getHttpServer())
        .get(path)
        .set('Origin', WEB_CLIENT);

      expect(headers['access-control-allow-origin']).toBe(WEB_CLIENT);
      expect(headers['access-control-allow-credentials']).toBe('true');
    }
  });

  it('allows no other origin', async () => {
    await start(WEB_CLIENT);

    for (const path of [WORKFLOW_PATH, '/api/auth/sign-in/email']) {
      const { headers } = await preflight(path, 'POST', 'http://other.test');

      expect(headers['access-control-allow-origin']).toBeUndefined();
    }
  });

  it('allows no origin when the address of the web client is not set', async () => {
    await start(undefined);

    for (const path of [WORKFLOW_PATH, '/api/auth/sign-in/email']) {
      const { headers } = await preflight(path, 'POST');

      expect(headers['access-control-allow-origin']).toBeUndefined();
    }
  });
});
