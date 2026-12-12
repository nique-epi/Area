import { Module } from '@nestjs/common';
import { RunsQueueModule } from '@/workflows/runs/jobs/index.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import { ExecutorService } from '@/workflows/runs/services/helpers/executor.service.ts';
import { RunsService } from '@/workflows/runs/services/runs.service.ts';

@Module({
  imports: [RunsQueueModule],
  providers: [WorkflowRunRepo, RunsService, ExecutorService],
  exports: [RunsService],
})
export class RunsModule {}
