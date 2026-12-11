import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  DocumentBuilder,
  type OpenAPIObject,
  SwaggerModule,
} from '@nestjs/swagger';
import packageJson from '@package.json' with { type: 'json' };
import { SESSION_COOKIE_NAME } from '@/auth/index.ts';

export const API_DOCS_PATH = 'docs';
export const API_DOCS_JSON_PATH = `${API_DOCS_PATH}/json`;
export const API_DOCS_YAML_PATH = `${API_DOCS_PATH}/yaml`;

// HealthController.live → "Health_live", which the generated client names
// healthLive. Nest's default, "HealthController_live", would name it
// healthControllerLive.
function operationId(controllerKey: string, methodKey: string): string {
  return `${controllerKey.replace(/Controller$/, '')}_${methodKey}`;
}

export function createApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('AREA API')
    .setDescription('Application server of the AREA automation platform')
    .setVersion(packageJson.version)
    .addCookieAuth(SESSION_COOKIE_NAME)
    .build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: operationId,
  });
}

export function setupApiDocs(app: NestExpressApplication): void {
  SwaggerModule.setup(API_DOCS_PATH, app, () => createApiDocument(app), {
    jsonDocumentUrl: API_DOCS_JSON_PATH,
    yamlDocumentUrl: API_DOCS_YAML_PATH,
  });
}
