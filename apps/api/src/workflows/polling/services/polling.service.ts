import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  type DetectedEvent,
  RegistryService,
} from '@/connectors/registry/index.ts';
import {
  DefinitionsService,
  type TriggerNode,
} from '@/workflows/definitions/index.ts';
import {
  POLL_INTERVAL_MS,
  POLL_JOB_RETENTION,
} from '@/workflows/polling/constants/polling.constants.ts';
import {
  POLL_TRIGGER_JOB,
  POLLS_QUEUE,
  type PollTriggerJob,
} from '@/workflows/polling/jobs/index.ts';
import { PolledWorkflowRepo } from '@/workflows/polling/repos/polled-workflow.repo.ts';
import { ProcessedEventRepo } from '@/workflows/polling/repos/processed-event.repo.ts';
import {
  scopedEvent,
  triggerScope,
} from '@/workflows/polling/services/helpers/polling.helper.ts';
import { RunsService } from '@/workflows/runs/index.ts';

/** Keeps one repeating poll of its trigger per enabled workflow, and runs it. */
@Injectable()
export class PollingService {
  constructor(
    @InjectQueue(POLLS_QUEUE) private readonly queue: Queue<PollTriggerJob>,
    private readonly workflows: PolledWorkflowRepo,
    private readonly events: ProcessedEventRepo,
    private readonly definitions: DefinitionsService,
    private readonly registry: RegistryService,
    private readonly runs: RunsService,
  ) {}

  async schedule(workflowId: string): Promise<void> {
    await this.queue.upsertJobScheduler(
      workflowId,
      { every: POLL_INTERVAL_MS },
      {
        name: POLL_TRIGGER_JOB,
        data: { workflowId },
        opts: POLL_JOB_RETENTION,
      },
    );
  }

  async unschedule(workflowId: string): Promise<void> {
    await this.queue.removeJobScheduler(workflowId);
  }

  async poll(workflowId: string): Promise<void> {
    const workflow = await this.workflows.find(workflowId);
    if (!workflow) {
      await this.unschedule(workflowId);
      return;
    }
    if (!workflow.enabled) {
      return;
    }
    const trigger = this.definitions.trigger(workflow.definition);
    const scope = triggerScope(trigger);
    const detected = await this.detected(workflowId, workflow.userId, trigger);
    const events = detected.map((event) => scopedEvent(scope, event));
    const ids = events.map(({ externalId }) => externalId);
    if (workflow.watchedTrigger !== scope) {
      await this.events.record(workflowId, ids);
      await this.workflows.watch(workflowId, workflow.updatedAt, scope);
      return;
    }
    const processed = new Set(
      await this.events.processedAmong(workflowId, ids),
    );
    for (const event of events) {
      if (!processed.has(event.externalId)) {
        await this.runs.enqueueEvent(workflowId, event);
        await this.events.record(workflowId, [event.externalId]);
      }
    }
  }

  private async detected(
    workflowId: string,
    userId: string,
    trigger: TriggerNode,
  ): Promise<DetectedEvent[]> {
    try {
      return await this.registry.detect(trigger.service, {
        action: trigger.action,
        parameters: trigger.parameters,
        userId,
      });
    } catch (error) {
      await this.runs.recordTriggerFailure(workflowId, trigger.id, error);
      throw error;
    }
  }

  async scheduleEnabled(): Promise<void> {
    for (const workflowId of await this.workflows.enabledIds()) {
      await this.schedule(workflowId);
    }
  }
}
