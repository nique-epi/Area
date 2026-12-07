import { Module } from '@nestjs/common';
import { AboutModule } from './about/index.js';
import { AuthModule } from './auth/index.js';
import { CatalogModule } from './connectors/catalog/index.js';
import { HealthController } from './health/health.controller.js';
import { DatabaseModule } from './database/index.js';

@Module({
  imports: [DatabaseModule, AuthModule, AboutModule, CatalogModule],
  controllers: [HealthController],
})
export class AppModule {}
