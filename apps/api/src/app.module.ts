import { Module } from '@nestjs/common';
import { AuthModule } from './auth/index.js';
import { HealthController } from './health/health.controller.js';
import { DatabaseModule } from './database/index.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [HealthController],
})
export class AppModule {}
