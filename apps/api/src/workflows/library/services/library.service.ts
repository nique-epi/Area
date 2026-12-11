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
  UpdateWorkflowInput,
} from '@/workflows/library/validators/library.dto.ts';
import { PollingService } from '@/workflows/polling/index.ts';

/** Saves the workflows of a user and keeps their polling in step with them. */
@Injectable()
export class LibraryService {
  constructor(
    private readonly workflows: WorkflowRepo,
    private readonly definitions: DefinitionsService,
    private readonly polling: PollingService,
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
      throw new NotFoundException(`no workflow ${id}`);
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
    const enabling = input.enabled === true && !before.enabled;
    const disabling = input.enabled === false && before.enabled;
    if (enabling) {
      await this.polling.schedule(id);
    }
    const after = await this.workflows.updateOwned(id, userId, {
      name: input.name,
      definition,
      enabled: input.enabled,
    });
    if (!after) {
      throw new NotFoundException(`no workflow ${id}`);
    }
    if (disabling) {
      await this.polling.unschedule(id);
    }
    return after;
  }

  async delete(id: string, userId: string): Promise<void> {
    if (!(await this.workflows.deleteOwned(id, userId))) {
      throw new NotFoundException(`no workflow ${id}`);
    }
    await this.polling.unschedule(id);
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
