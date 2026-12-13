import type { OpenAPIObject } from '@nestjs/swagger';
import {
  AUTH_BASE_PATH,
  AUTH_DOCS_TAG,
} from '@/auth/constants/auth.constants.ts';

type Schemas = NonNullable<NonNullable<OpenAPIObject['components']>['schemas']>;

// The part of Better Auth's generated document that /docs keeps.
export type GeneratedAuthDocument = {
  paths: Record<string, object>;
  components?: { schemas?: Schemas };
};

export type AuthDocumentPart = {
  paths: OpenAPIObject['paths'];
  schemas: Schemas;
};

// Better Auth writes paths relative to its basePath, tags its own routes
// "Default", and marks each one with a bearer scheme the API does not enable.
export function toAuthDocumentPart(
  generated: GeneratedAuthDocument,
): AuthDocumentPart {
  const paths = Object.fromEntries(
    Object.entries(generated.paths).map(([route, operations]) => [
      `${AUTH_BASE_PATH}${route}`,
      Object.fromEntries(
        // Object.entries drops the value type of an interface without an index
        // signature, which Better Auth's path items are.
        (Object.entries(operations) as [string, Record<string, unknown>][]).map(
          ([method, operation]) => [
            method,
            {
              ...Object.fromEntries(
                Object.entries(operation).filter(([key]) => key !== 'security'),
              ),
              tags: [AUTH_DOCS_TAG],
            },
          ],
        ),
      ),
    ]),
  );
  return { paths, schemas: generated.components?.schemas ?? {} };
}

export function mergeAuthDocument(
  document: OpenAPIObject,
  auth: AuthDocumentPart,
): OpenAPIObject {
  const schemas = document.components?.schemas ?? {};
  const clash =
    Object.keys(auth.paths).find((route) => route in document.paths) ??
    Object.keys(auth.schemas).find((name) => name in schemas);
  if (clash) {
    throw new Error(`${clash} is described by both Nest and Better Auth`);
  }
  return {
    ...document,
    paths: { ...document.paths, ...auth.paths },
    components: {
      ...document.components,
      schemas: { ...schemas, ...auth.schemas },
    },
  };
}
