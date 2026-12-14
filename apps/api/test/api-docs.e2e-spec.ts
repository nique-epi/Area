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

  it('GET /docs serves the Scalar API reference of /docs/json', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs')
      .expect(200);
    expect(response.type).toBe('text/html');
    expect(response.text).toContain('@scalar/api-reference');
    expect(response.text).toContain('/docs/json');
  });

  it('GET /docs/unknown answers 404 instead of the API reference', async () => {
    await request(app.getHttpServer()).get('/docs/unknown').expect(404);
  });

  it('GET /docs/json describes GET /health/live and its response', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/json')
      .expect(200);
    const document = response.body as OpenAPIObject;
    expect(document.paths['/health/live']).toMatchObject({
      get: {
        operationId: 'Health_live',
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

  it('GET /docs/json describes GET /about.json and its response', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/json')
      .expect(200);
    const document = response.body as OpenAPIObject;
    expect(document.paths['/about.json']).toMatchObject({
      get: {
        tags: ['about'],
        responses: {
          '200': {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AboutResponseDto' },
              },
            },
          },
        },
      },
    });
    expect(document.components?.schemas?.AboutServerDto).toMatchObject({
      properties: {
        current_time: { type: 'integer' },
        services: {
          type: 'array',
          items: { $ref: '#/components/schemas/AboutServiceDto' },
        },
      },
      required: ['current_time', 'services'],
    });
    expect(document.components?.schemas?.AboutClientDto).toMatchObject({
      properties: { host: { type: 'string' } },
      required: ['host'],
    });
  });

  it('GET /docs/json describes GET /services with the parameters and published keys', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/json')
      .expect(200);
    const document = response.body as OpenAPIObject;
    expect(document.paths['/services']).toMatchObject({
      get: {
        tags: ['services'],
        responses: {
          '200': {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CatalogResponseDto' },
              },
            },
          },
        },
      },
    });
    expect(document.components?.schemas?.CatalogNodeDto).toMatchObject({
      properties: {
        parameters: { $ref: '#/components/schemas/ParameterSchemaDto' },
        publishes: {
          type: 'array',
          items: { $ref: '#/components/schemas/PublishedKeyDto' },
        },
      },
      required: ['id', 'name', 'description', 'parameters', 'publishes'],
    });
    expect(document.components?.schemas?.ParameterSchemaDto).toMatchObject({
      properties: {
        properties: {
          type: 'object',
          additionalProperties: {
            oneOf: [
              { $ref: '#/components/schemas/StringParameterDto' },
              { $ref: '#/components/schemas/NumberParameterDto' },
              { $ref: '#/components/schemas/BooleanParameterDto' },
            ],
          },
        },
        additionalProperties: { type: 'boolean', enum: [false] },
      },
    });
    expect(document.components?.schemas?.StringParameterDto).toMatchObject({
      required: ['type', 'description'],
    });
  });

  it('GET /docs/json describes the 200 and 503 answers of GET /health/ready', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/json')
      .expect(200);
    const document = response.body as OpenAPIObject;
    const answerWith = (statuses: string[]) => ({
      content: {
        'application/json': {
          schema: { properties: { status: { enum: statuses } } },
        },
      },
    });
    expect(document.paths['/health/ready']).toMatchObject({
      get: {
        responses: {
          '200': answerWith(['ok', 'degraded']),
          '503': answerWith(['error', 'shutting_down']),
        },
      },
    });
  });

  it('GET /docs/json describes the Better Auth routes the clients call', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/json')
      .expect(200);
    const document = response.body as OpenAPIObject;
    expect(document.openapi).toBe('3.1.0');
    for (const route of [
      '/api/auth/sign-up/email',
      '/api/auth/sign-in/email',
      '/api/auth/sign-out',
    ]) {
      expect(document.paths[route]?.post).toMatchObject({
        tags: ['auth'],
        responses: { '200': {}, '400': {}, '401': {}, '429': {} },
      });
    }
    expect(
      document.paths['/api/auth/sign-up/email']?.post?.requestBody,
    ).toBeDefined();
    expect(
      document.paths['/api/auth/sign-in/email']?.post?.requestBody,
    ).toBeDefined();
    expect(document.paths['/api/auth/verify-email']?.get).toBeDefined();
    expect(document.paths['/api/auth/get-session']?.get).toBeDefined();
  });

  it('GET /api/auth/reference is not served: /docs is the only reference', async () => {
    await request(app.getHttpServer()).get('/api/auth/reference').expect(404);
  });

  it('GET /docs/yaml serves the same document as YAML', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/yaml')
      .expect(200);
    expect(response.type).toBe('text/yaml');
    expect(response.text).toContain('/health/live:');
  });
});
