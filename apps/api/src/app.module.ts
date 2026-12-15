import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AboutModule } from '@/about/index.ts';
import { createValidationPipe } from '@/app.validation.ts';
import { AuthModule } from '@/auth/index.ts';
import { ConnectionsModule } from '@/connections/index.ts';
import { CatalogModule } from '@/connectors/catalog/index.ts';
import { ConnectorsModule } from '@/connectors/connectors.module.ts';
import { DatabaseModule } from '@/database/index.ts';
import { HealthModule } from '@/health/index.ts';
import { JobsMonitorModule } from '@/jobs-monitor/index.ts';
import { QueueModule } from '@/queue/index.ts';
import { LibraryModule } from '@/workflows/library/index.ts';

@Module({
  imports: [
    DatabaseModule,
    QueueModule,
    AuthModule,
    HealthModule,
    AboutModule,
    CatalogModule,
    ConnectionsModule,
    ConnectorsModule,
    LibraryModule,
    JobsMonitorModule,
  ],
  providers: [{ provide: APP_PIPE, useFactory: createValidationPipe }],
})
export class AppModule {}
