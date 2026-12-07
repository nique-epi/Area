import { Module } from '@nestjs/common';
import { AuthModule } from '@/auth/index.ts';
import { HealthController } from '@/health/health.controller.ts';
import { DatabaseModule } from '@/database/index.ts';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [HealthController],
})
export class AppModule {}
