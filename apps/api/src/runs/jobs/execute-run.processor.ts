import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { RunsService } from '../services/runs.service.js';
import { RUNS_QUEUE } from './constants.js';
import type { ExecuteRunJob } from './types.js';

/** Consumes the queue of workflow runs; registered by the worker only. */
@Processor(RUNS_QUEUE)
export class ExecuteRunProcessor extends WorkerHost {
  constructor(private readonly runs: RunsService) {
    super();
  }

  process(job: Job<ExecuteRunJob>): Promise<void> {
    return this.runs.execute(job.data);
  }
}
