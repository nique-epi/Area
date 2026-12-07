import { Module } from '@nestjs/common';
import { AuthModule } from '@/auth/index.ts';
import { DatabaseModule } from '@/database/index.ts';
import { HealthModule } from '@/health/index.ts';

@Module({
  imports: [DatabaseModule, AuthModule, HealthModule],
})
export class AppModule {}
