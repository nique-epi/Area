import type { INestApplication } from '@nestjs/common';
import { webClientOrigins } from '@/auth/index.ts';

const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export function setupCors(app: INestApplication): void {
  app.enableCors({
    origin: webClientOrigins(),
    methods: ALLOWED_METHODS,
    credentials: true,
  });
}
