import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import packageJson from '../package.json' with { type: 'json' };

export const API_DOCS_PATH = 'docs';

export function setupApiDocs(app: NestExpressApplication): void {
  const config = new DocumentBuilder()
    .setTitle('AREA API')
    .setDescription('Application server of the AREA automation platform')
    .setVersion(packageJson.version)
    .build();
  SwaggerModule.setup(API_DOCS_PATH, app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
