import { Module } from '@nestjs/common';
import { RunsQueueModule } from '@/workflows/runs/jobs/index.ts';
import { WorkflowRunRepo } from '@/workflows/runs/repos/workflow-run.repo.ts';
import { RunsService } from '@/workflows/runs/services/runs.service.ts';

@Module({
  imports: [RunsQueueModule],
  providers: [WorkflowRunRepo, RunsService],
  exports: [RunsService],
})
export class RunsModule {}
