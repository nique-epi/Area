import { Injectable } from '@nestjs/common';
import {
  type PublishedValues,
  ReactionNotSupportedError,
  RegistryService,
} from '@/connectors/registry/index.ts';
import {
  DefinitionsService,
  type ReactionNode,
} from '@/workflows/definitions/index.ts';
import type { ExecuteRunJob } from '@/workflows/runs/jobs/index.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import {
  checkedParameters,
  runNodes,
} from '@/workflows/runs/services/helpers/execution.helper.ts';

/** Executes the nodes of one run: follows its workflow from the trigger and carries out its reactions. */
@Injectable()
export class ExecutorService {
  constructor(
    private readonly runs: WorkflowRunRepo,
    private readonly definitions: DefinitionsService,
    private readonly registry: RegistryService,
  ) {}

  async run({ workflowId, trigger }: ExecuteRunJob): Promise<void> {
    const workflow = await this.runs.workflowOf(workflowId);
    await runNodes(
      this.definitions.parse(workflow.definition),
      trigger,
      (node, parameters) => this.react(workflow.userId, node, parameters),
    );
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
