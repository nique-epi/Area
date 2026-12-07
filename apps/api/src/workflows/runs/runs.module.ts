import { Module } from '@nestjs/common';
import { RunsQueueModule } from './jobs/index.ts';
import { WorkflowRunRepo } from './repos/workflow-run.repo.ts';
import { RunsService } from './services/runs.service.ts';

@Module({
  imports: [RunsQueueModule],
  providers: [WorkflowRunRepo, RunsService],
  exports: [RunsService],
})
export class RunsModule {}
