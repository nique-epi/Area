import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  DocumentBuilder,
  type OpenAPIObject,
  SwaggerModule,
} from '@nestjs/swagger';
import packageJson from '@package.json' with { type: 'json' };
import {
  AuthDocsService,
  mergeAuthDocument,
  SESSION_COOKIE_NAME,
} from '@/auth/index.ts';

export const API_DOCS_PATH = 'docs';
export const API_DOCS_JSON_PATH = `${API_DOCS_PATH}/json`;
export const API_DOCS_YAML_PATH = `${API_DOCS_PATH}/yaml`;

// Better Auth describes its routes in OpenAPI 3.1 (type arrays for nullable
// fields); the whole document follows.
const OPENAPI_VERSION = '3.1.0';

// HealthController.live → "Health_live", which the generated client names
// healthLive. Nest's default, "HealthController_live", would name it
// healthControllerLive.
function operationId(controllerKey: string, methodKey: string): string {
  return `${controllerKey.replace(/Controller$/, '')}_${methodKey}`;
}

export async function createApiDocument(
  app: INestApplication,
): Promise<OpenAPIObject> {
  const config = new DocumentBuilder()
    .setOpenAPIVersion(OPENAPI_VERSION)
    .setTitle('AREA API')
    .setDescription('Application server of the AREA automation platform')
    .setVersion(packageJson.version)
    .addCookieAuth(SESSION_COOKIE_NAME)
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: operationId,
  });
  return mergeAuthDocument(
    document,
    await app.get(AuthDocsService).describeRoutes(),
  );
}

export async function setupApiDocs(app: NestExpressApplication): Promise<void> {
  SwaggerModule.setup(API_DOCS_PATH, app, await createApiDocument(app), {
    jsonDocumentUrl: API_DOCS_JSON_PATH,
    yamlDocumentUrl: API_DOCS_YAML_PATH,
  });
}
