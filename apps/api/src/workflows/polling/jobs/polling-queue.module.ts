import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { POLLS_QUEUE } from '@/workflows/polling/jobs/constants.ts';

/** Registers the queue of trigger polls, for the producers and the worker. */
@Module({
  imports: [BullModule.registerQueue({ name: POLLS_QUEUE })],
  exports: [BullModule],
})
export class PollingQueueModule {}
