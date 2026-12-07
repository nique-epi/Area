import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  EXECUTE_RUN_JOB,
  type ExecuteRunJob,
  RUNS_QUEUE,
} from '@/workflows/runs/jobs/index.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';

/** Queues the runs of a workflow and executes them in the worker. */
@Injectable()
export class RunsService {
  constructor(
    private readonly runs: WorkflowRunRepo,
    @InjectQueue(RUNS_QUEUE) private readonly queue: Queue<ExecuteRunJob>,
  ) {}

  async enqueue(workflowId: string): Promise<string> {
    const runId = randomUUID();
    await this.queue.add(
      EXECUTE_RUN_JOB,
      { runId, workflowId },
      { jobId: runId },
    );
    return runId;
  }

  async execute({ runId, workflowId }: ExecuteRunJob): Promise<void> {
    await this.runs.start(runId, workflowId);
    await this.runs.succeed(runId);
  }
}
