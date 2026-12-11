import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { POLL_INTERVAL_MS } from '@/workflows/polling/constants/polling.constants.ts';
import {
  POLL_TRIGGER_JOB,
  POLLS_QUEUE,
  type PollTriggerJob,
} from '@/workflows/polling/jobs/index.ts';

/** Keeps one repeating poll of its trigger per enabled workflow. */
@Injectable()
export class PollingService {
  constructor(
    @InjectQueue(POLLS_QUEUE) private readonly queue: Queue<PollTriggerJob>,
  ) {}

  async schedule(workflowId: string): Promise<void> {
    await this.queue.upsertJobScheduler(
      workflowId,
      { every: POLL_INTERVAL_MS },
      { name: POLL_TRIGGER_JOB, data: { workflowId } },
    );
  }

  async unschedule(workflowId: string): Promise<void> {
    await this.queue.removeJobScheduler(workflowId);
  }
}
