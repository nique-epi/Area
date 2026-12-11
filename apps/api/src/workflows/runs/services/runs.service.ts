import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  EXECUTE_RUN_JOB,
  type ExecuteRunJob,
  RUNS_QUEUE,
} from '@/workflows/runs/jobs/index.ts';
import type {
  RunCursor,
  RunPage,
} from '@/workflows/runs/models/workflow-run.model.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import { ExecutorService } from '@/workflows/runs/services/helpers/executor.service.ts';
import { failureMessage } from '@/workflows/runs/services/helpers/failure.helper.ts';

/** Queues the runs of a workflow, executes them in the worker and reads their history. */
@Injectable()
export class RunsService {
  constructor(
    private readonly runs: WorkflowRunRepo,
    private readonly executor: ExecutorService,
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
    try {
      await this.executor.run();
    } catch (error) {
      await this.runs.fail(runId, failureMessage(error));
      throw error;
    }
    await this.runs.succeed(runId);
  }

  async listOf(
    workflowId: string,
    limit: number,
    after?: RunCursor,
  ): Promise<RunPage> {
    const rows = await this.runs.listOf(workflowId, limit + 1, after);
    const runs = rows.slice(0, limit);
    const last = runs.at(-1);
    const next =
      rows.length > limit && last
        ? { startedAt: last.startedAt, id: last.id }
        : null;
    return { runs, next };
  }
}
