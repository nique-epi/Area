import { Module } from '@nestjs/common';
import { AuthModule } from './auth/index.js';
import { DatabaseModule } from './database/index.js';
import { HealthModule } from './health/index.js';

@Module({
  imports: [DatabaseModule, AuthModule, HealthModule],
})
export class AppModule {}
