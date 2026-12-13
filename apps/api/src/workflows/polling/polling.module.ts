import { Module } from '@nestjs/common';
import { RegistryModule } from '@/connectors/registry/index.ts';
import { DefinitionsModule } from '@/workflows/definitions/index.ts';
import { PollingQueueModule } from '@/workflows/polling/jobs/index.ts';
import { PolledWorkflowRepo } from '@/workflows/polling/repos/polled-workflow.repo.ts';
import { ProcessedEventRepo } from '@/workflows/polling/repos/processed-event.repo.ts';
import { PollingService } from '@/workflows/polling/services/polling.service.ts';
import { RunsModule } from '@/workflows/runs/index.ts';

@Module({
  imports: [PollingQueueModule, RegistryModule, DefinitionsModule, RunsModule],
  providers: [PolledWorkflowRepo, ProcessedEventRepo, PollingService],
  exports: [PollingService],
})
export class PollingModule {}
