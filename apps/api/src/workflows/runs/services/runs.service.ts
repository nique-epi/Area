import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  type PublishedValues,
  ReactionNotSupportedError,
  RegistryService,
} from '@/connectors/registry/index.ts';
import {
  DefinitionsService,
  type ReactionNode,
} from '@/workflows/definitions/index.ts';
import {
  EXECUTE_RUN_JOB,
  type ExecuteRunJob,
  RUNS_QUEUE,
} from '@/workflows/runs/jobs/index.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import {
  checkedParameters,
  failureOf,
  runNodes,
} from '@/workflows/runs/services/helpers/execution.helper.ts';

/** Queues the runs of a workflow and executes them in the worker. */
@Injectable()
export class RunsService {
  constructor(
    private readonly runs: WorkflowRunRepo,
    private readonly definitions: DefinitionsService,
    private readonly registry: RegistryService,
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

  async execute({ runId, workflowId, trigger }: ExecuteRunJob): Promise<void> {
    const { workflow } = await this.runs.start(runId, workflowId);
    try {
      await runNodes(
        this.definitions.parse(workflow.definition),
        trigger,
        (node, parameters) => this.react(workflow.userId, node, parameters),
      );
    } catch (error) {
      await this.runs.fail(runId, failureOf(error));
      return;
    }
    await this.runs.succeed(runId);
  }

  private react(
    userId: string,
    node: ReactionNode,
    parameters: PublishedValues,
  ): Promise<PublishedValues> {
    const declared = this.registry
      .get(node.service)
      .definition.reactions.find(({ id }) => id === node.reaction);
    if (!declared) {
      throw new ReactionNotSupportedError(node.service, node.reaction);
    }
    return this.registry.react(node.service, {
      reaction: node.reaction,
      parameters: checkedParameters(parameters, declared.parameters),
      userId,
    });
  }
}
