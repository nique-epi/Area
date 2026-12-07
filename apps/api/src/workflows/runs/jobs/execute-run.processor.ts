import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { RunsService } from '@/workflows/runs/services/runs.service.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/constants.ts';
import type { ExecuteRunJob } from '@/workflows/runs/jobs/types.ts';

/** Consumes the queue of workflow runs. */
@Processor(RUNS_QUEUE)
export class ExecuteRunProcessor extends WorkerHost {
  constructor(private readonly runs: RunsService) {
    super();
  }

  process(job: Job<ExecuteRunJob>): Promise<void> {
    return this.runs.execute(job.data);
  }
}
