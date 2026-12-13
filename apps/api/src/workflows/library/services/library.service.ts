import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DefinitionsService,
  InvalidDefinitionException,
  type WorkflowDefinition,
} from '@/workflows/definitions/index.ts';
import type { Workflow } from '@/workflows/library/models/workflow.model.ts';
import { WorkflowRepo } from '@/workflows/library/repos/workflow.repo.ts';
import type {
  CreateWorkflowInput,
  RunPageInput,
  UpdateWorkflowInput,
} from '@/workflows/library/validators/library.dto.ts';
import { PollingService } from '@/workflows/polling/index.ts';
import { type RunPage, RunsService } from '@/workflows/runs/index.ts';

const unknownWorkflow = (id: string) =>
  new NotFoundException(`no workflow ${id}`);

/** Saves the workflows of a user and keeps their polling in step with them. */
@Injectable()
export class LibraryService {
  constructor(
    private readonly workflows: WorkflowRepo,
    private readonly definitions: DefinitionsService,
    private readonly polling: PollingService,
    private readonly runs: RunsService,
  ) {}

  async create(userId: string, input: CreateWorkflowInput): Promise<Workflow> {
    const workflow = await this.workflows.create(userId, {
      name: input.name,
      definition: this.checked(input.definition),
      enabled: input.enabled ?? true,
    });
    if (workflow.enabled) {
      try {
        await this.polling.schedule(workflow.id);
      } catch (error) {
        await this.workflows.deleteOwned(workflow.id, userId);
        throw error;
      }
    }
    return workflow;
  }

  list(userId: string): Promise<Workflow[]> {
    return this.workflows.listOwned(userId);
  }

  async get(id: string, userId: string): Promise<Workflow> {
    const workflow = await this.workflows.findOwned(id, userId);
    if (!workflow) {
      throw unknownWorkflow(id);
    }
    return workflow;
  }

  async update(
    id: string,
    userId: string,
    input: UpdateWorkflowInput,
  ): Promise<Workflow> {
    const before = await this.get(id, userId);
    const definition =
      input.definition === undefined
        ? undefined
        : this.checked(input.definition);
    if (input.enabled === true) {
      await this.polling.schedule(id);
    }
    const state = {
      enabled: input.enabled,
      watchedTrigger:
        input.enabled === undefined || input.enabled === before.enabled
          ? undefined
          : null,
    };
    const isModified = input.name !== undefined || definition !== undefined;
    const after = isModified
      ? await this.workflows.updateOwned(id, userId, {
          name: input.name,
          definition,
          ...state,
        })
      : await this.workflows.switchOwned(id, userId, state);
    if (!after) {
      throw unknownWorkflow(id);
    }
    if (input.enabled === false) {
      await this.polling.unschedule(id);
    }
    return after;
  }

  async delete(id: string, userId: string): Promise<void> {
    if (!(await this.workflows.deleteOwned(id, userId))) {
      throw unknownWorkflow(id);
    }
    await this.polling.unschedule(id);
  }

  /** The runs of one of the user's workflows, newest first. */
  async listRuns(
    id: string,
    userId: string,
    page: RunPageInput,
  ): Promise<RunPage> {
    await this.get(id, userId);
    return this.runs.listOf(id, page.limit, page.cursor);
  }

  private checked(definition: WorkflowDefinition): WorkflowDefinition {
    try {
      return this.definitions.parse(definition);
    } catch (error) {
      if (error instanceof InvalidDefinitionException) {
        throw new InvalidDefinitionException(
          error.problems.map(({ path, message }) => ({
            path: `definition.${path}`,
            message,
          })),
        );
      }
      throw error;
    }
  }
}
