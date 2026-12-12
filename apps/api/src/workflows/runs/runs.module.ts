import { Module } from '@nestjs/common';
import { RegistryModule } from '@/connectors/registry/index.ts';
import { DefinitionsModule } from '@/workflows/definitions/index.ts';
import { RunsQueueModule } from '@/workflows/runs/jobs/index.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import { ExecutorService } from '@/workflows/runs/services/helpers/executor.service.ts';
import { RunsService } from '@/workflows/runs/services/runs.service.ts';

@Module({
  imports: [RunsQueueModule, DefinitionsModule, RegistryModule],
  providers: [WorkflowRunRepo, RunsService, ExecutorService],
  exports: [RunsService],
})
export class RunsModule {}
