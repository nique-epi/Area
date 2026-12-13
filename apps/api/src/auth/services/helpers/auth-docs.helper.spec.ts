import type { OpenAPIObject } from '@nestjs/swagger';
import {
  mergeAuthDocument,
  toAuthDocumentPart,
} from '@/auth/services/helpers/auth-docs.helper.ts';

const generated = {
  paths: {
    '/sign-in/email': {
      post: {
        tags: ['Default'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Success' } },
      },
    },
  },
  components: { schemas: { User: { type: 'object' } } },
};

const nestDocument: OpenAPIObject = {
  openapi: '3.1.0',
  info: { title: 'AREA API', version: '0.0.0' },
  paths: { '/health/live': {} },
  components: { schemas: { HealthStatusDto: { type: 'object' } } },
};

describe('toAuthDocumentPart', () => {
  it('prefixes every path with the auth base path', () => {
    expect(Object.keys(toAuthDocumentPart(generated).paths)).toEqual([
      '/api/auth/sign-in/email',
    ]);
  });

  it('tags every operation auth and drops the bearer security', () => {
    expect(
      toAuthDocumentPart(generated).paths['/api/auth/sign-in/email'],
    ).toEqual({
      post: {
        tags: ['auth'],
        responses: { '200': { description: 'Success' } },
      },
    });
  });

  it('keeps the generated schemas', () => {
    expect(toAuthDocumentPart(generated).schemas).toEqual({
      User: { type: 'object' },
    });
  });
});

describe('mergeAuthDocument', () => {
  it('adds the auth paths and schemas next to the Nest ones', () => {
    const merged = mergeAuthDocument(
      nestDocument,
      toAuthDocumentPart(generated),
    );
    expect(Object.keys(merged.paths)).toEqual([
      '/health/live',
      '/api/auth/sign-in/email',
    ]);
    expect(Object.keys(merged.components?.schemas ?? {})).toEqual([
      'HealthStatusDto',
      'User',
    ]);
  });

  it('refuses a schema both sides define', () => {
    expect(() =>
      mergeAuthDocument(nestDocument, {
        paths: {},
        schemas: { HealthStatusDto: {} },
      }),
    ).toThrow('HealthStatusDto is described by both Nest and Better Auth');
  });

  it('refuses a path both sides define', () => {
    expect(() =>
      mergeAuthDocument(nestDocument, {
        paths: { '/health/live': {} },
        schemas: {},
      }),
    ).toThrow('/health/live is described by both Nest and Better Auth');
  });
});
