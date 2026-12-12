import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { DetectedEvent } from '@/connectors/registry/index.ts';
import {
  EXECUTE_RUN_JOB,
  type ExecuteRunJob,
  RUNS_QUEUE,
} from '@/workflows/runs/jobs/index.ts';
import { eventRunId } from '@/workflows/runs/services/helpers/run.helper.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';

/** Queues the runs of a workflow and executes them in the worker. */
@Injectable()
export class RunsService {
  constructor(
    private readonly runs: WorkflowRunRepo,
    @InjectQueue(RUNS_QUEUE) private readonly queue: Queue<ExecuteRunJob>,
  ) {}

  enqueue(workflowId: string): Promise<string> {
    return this.add({ runId: randomUUID(), workflowId });
  }

  enqueueEvent(workflowId: string, event: DetectedEvent): Promise<string> {
    const runId = eventRunId(workflowId, event.externalId);
    return this.add({ runId, workflowId, event });
  }

  private async add(job: ExecuteRunJob): Promise<string> {
    await this.queue.add(EXECUTE_RUN_JOB, job, { jobId: job.runId });
    return job.runId;
  }

  async execute({ runId, workflowId }: ExecuteRunJob): Promise<void> {
    await this.runs.start(runId, workflowId);
    await this.runs.succeed(runId);
  }
}
