import { Module } from '@nestjs/common';
import { RunsQueueModule } from './jobs/index.js';
import { WorkflowRunRepo } from './repos/workflow-run.repo.js';
import { RunsService } from './services/runs.service.js';

@Module({
  imports: [RunsQueueModule],
  providers: [WorkflowRunRepo, RunsService],
  exports: [RunsService],
})
export class RunsModule {}
