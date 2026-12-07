import { Module } from '@nestjs/common';
import { AboutModule } from './about/index.ts';
import { AuthModule } from './auth/index.ts';
import { CatalogModule } from './connectors/catalog/index.ts';
import { DatabaseModule } from './database/index.ts';
import { HealthModule } from './health/index.ts';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    HealthModule,
    AboutModule,
    CatalogModule,
  ],
})
export class AppModule {}
