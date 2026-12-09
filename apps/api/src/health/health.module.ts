import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from '@/health/controllers/health.controller.ts';
import { HealthService } from '@/health/services/health.service.ts';
import { RunsQueueModule } from '@/workflows/runs/jobs/index.ts';

@Module({
  imports: [TerminusModule, RunsQueueModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
