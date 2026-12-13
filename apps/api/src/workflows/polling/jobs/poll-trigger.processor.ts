import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { OnApplicationBootstrap } from '@nestjs/common';
import type { Job } from 'bullmq';
import { POLLS_QUEUE } from '@/workflows/polling/jobs/constants.ts';
import type { PollTriggerJob } from '@/workflows/polling/jobs/types.ts';
import { PollingService } from '@/workflows/polling/services/polling.service.ts';

/** Consumes the polls, and schedules the poll of every enabled workflow when the worker starts. */
@Processor(POLLS_QUEUE)
export class PollTriggerProcessor
  extends WorkerHost
  implements OnApplicationBootstrap
{
  constructor(private readonly polling: PollingService) {
    super();
  }

  onApplicationBootstrap(): Promise<void> {
    return this.polling.scheduleEnabled();
  }

  process(job: Job<PollTriggerJob>): Promise<void> {
    return this.polling.poll(job.data.workflowId);
  }
}
