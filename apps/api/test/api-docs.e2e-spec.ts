import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import { createAuthTestApp } from '@test/test-helpers/auth-app.test-helper.ts';

describe('API docs (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createAuthTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /docs serves the Swagger UI', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs')
      .expect(200);
    expect(response.type).toBe('text/html');
    expect(response.text).toContain('swagger-ui');
  });

  it('GET /docs/json describes GET /health/live and its response', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/json')
      .expect(200);
    const document = response.body as OpenAPIObject;
    expect(document.paths['/health/live']).toMatchObject({
      get: {
        responses: {
          '200': {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthStatusDto' },
              },
            },
          },
        },
      },
    });
    expect(document.components?.schemas?.HealthStatusDto).toEqual({
      type: 'object',
      properties: { status: { type: 'string', enum: ['ok'], example: 'ok' } },
      required: ['status'],
    });
  });

  it('GET /docs/yaml serves the same document as YAML', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/yaml')
      .expect(200);
    expect(response.type).toBe('text/yaml');
    expect(response.text).toContain('/health/live:');
  });
});
