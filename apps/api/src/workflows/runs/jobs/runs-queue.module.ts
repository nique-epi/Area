import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import {
  RUN_JOB_RETENTION,
  RUNS_QUEUE,
} from '@/workflows/runs/jobs/constants.ts';

/** Registers the queue of workflow runs, for the producers and the worker. */
@Module({
  imports: [
    BullModule.registerQueue({
      name: RUNS_QUEUE,
      defaultJobOptions: {
        removeOnComplete: RUN_JOB_RETENTION,
        removeOnFail: RUN_JOB_RETENTION,
      },
    }),
  ],
  exports: [BullModule],
})
export class RunsQueueModule {}
