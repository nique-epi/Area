import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { PublishedValues } from '@/connectors/registry/index.ts';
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
import { failureOf } from '@/workflows/runs/services/helpers/execution.helper.ts';

/** Queues the runs of a workflow, executes them in the worker and reads their history. */
@Injectable()
export class RunsService {
  private readonly logger = new Logger(RunsService.name);

  constructor(
    private readonly runs: WorkflowRunRepo,
    private readonly executor: ExecutorService,
    @InjectQueue(RUNS_QUEUE) private readonly queue: Queue<ExecuteRunJob>,
  ) {}

  async enqueue(workflowId: string, trigger: PublishedValues): Promise<string> {
    const runId = randomUUID();
    await this.queue.add(
      EXECUTE_RUN_JOB,
      { runId, workflowId, trigger },
      { jobId: runId },
    );
    return runId;
  }

  async execute(job: ExecuteRunJob): Promise<void> {
    const { runId, workflowId } = job;
    if (!(await this.runs.start(runId, workflowId))) {
      return;
    }
    try {
      await this.executor.run(job);
    } catch (error) {
      await this.recordFailure(runId, error);
      throw error;
    }
    await this.runs.succeed(runId);
  }

  private async recordFailure(runId: string, error: unknown): Promise<void> {
    this.logger.error(
      `run ${runId} failed`,
      error instanceof Error ? error.stack : String(error),
    );
    try {
      await this.runs.fail(runId, failureOf(error));
    } catch (recordError) {
      throw new AggregateError(
        [error, recordError],
        `run ${runId} failed and its failure could not be recorded`,
        { cause: recordError },
      );
    }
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
