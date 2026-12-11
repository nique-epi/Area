import { Module } from '@nestjs/common';
import { PollingQueueModule } from '@/workflows/polling/jobs/index.ts';
import { PollingService } from '@/workflows/polling/services/polling.service.ts';

@Module({
  imports: [PollingQueueModule],
  providers: [PollingService],
  exports: [PollingService],
})
export class PollingModule {}
