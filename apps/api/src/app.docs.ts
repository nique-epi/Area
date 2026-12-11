import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import packageJson from '@package.json' with { type: 'json' };
import { SESSION_COOKIE_NAME } from '@/auth/index.ts';

export const API_DOCS_PATH = 'docs';
export const API_DOCS_JSON_PATH = `${API_DOCS_PATH}/json`;
export const API_DOCS_YAML_PATH = `${API_DOCS_PATH}/yaml`;

export function setupApiDocs(app: NestExpressApplication): void {
  const config = new DocumentBuilder()
    .setTitle('AREA API')
    .setDescription('Application server of the AREA automation platform')
    .setVersion(packageJson.version)
    .addCookieAuth(SESSION_COOKIE_NAME)
    .build();
  SwaggerModule.setup(
    API_DOCS_PATH,
    app,
    () => SwaggerModule.createDocument(app, config),
    {
      jsonDocumentUrl: API_DOCS_JSON_PATH,
      yamlDocumentUrl: API_DOCS_YAML_PATH,
    },
  );
}
