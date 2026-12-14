import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type {
  DetectedEvent,
  PublishedValues,
} from '@/connectors/registry/index.ts';
import {
  EXECUTE_RUN_JOB,
  type ExecuteRunJob,
  RUNS_QUEUE,
} from '@/workflows/runs/jobs/index.ts';
import type {
  RunCursor,
  RunFailure,
  RunPage,
} from '@/workflows/runs/models/workflow-run.model.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import { ExecutorService } from '@/workflows/runs/services/helpers/executor.service.ts';
import { failureOf } from '@/workflows/runs/services/helpers/execution.helper.ts';
import { ownerMessage } from '@/workflows/runs/services/helpers/failure.helper.ts';
import { eventRunId } from '@/workflows/runs/services/helpers/run.helper.ts';

/** Queues the runs of a workflow, executes them in the worker and reads their history. */
@Injectable()
export class RunsService {
  private readonly logger = new Logger(RunsService.name);

  constructor(
    private readonly runs: WorkflowRunRepo,
    private readonly executor: ExecutorService,
    @InjectQueue(RUNS_QUEUE) private readonly queue: Queue<ExecuteRunJob>,
  ) {}

  enqueue(workflowId: string, trigger: PublishedValues): Promise<string> {
    return this.add({ runId: randomUUID(), workflowId, trigger });
  }

  enqueueEvent(workflowId: string, event: DetectedEvent): Promise<string> {
    const runId = eventRunId(workflowId, event.externalId);
    return this.add({ runId, workflowId, trigger: event.published });
  }

  private async add(job: ExecuteRunJob): Promise<string> {
    await this.queue.add(EXECUTE_RUN_JOB, job, { jobId: job.runId });
    return job.runId;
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

  /** Writes in the history that the trigger could not be read, once until the history moves on. */
  async recordTriggerFailure(
    workflowId: string,
    triggerId: string,
    error: unknown,
  ): Promise<void> {
    const message = ownerMessage(error);
    if (message === null) {
      return;
    }
    try {
      await this.writeTriggerFailure(workflowId, {
        failedNodeId: triggerId,
        error: message,
      });
    } catch (recordError) {
      throw new AggregateError(
        [error, recordError],
        `the refused trigger of workflow ${workflowId} could not be recorded`,
        { cause: recordError },
      );
    }
  }

  private async writeTriggerFailure(
    workflowId: string,
    failure: RunFailure,
  ): Promise<void> {
    const [latest] = await this.runs.listOf(workflowId, 1);
    if (
      latest?.failedNodeId === failure.failedNodeId &&
      latest.error === failure.error
    ) {
      return;
    }
    await this.runs.failBeforeStart(workflowId, failure);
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
