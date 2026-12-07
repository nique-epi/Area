import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/index.ts';
import { QueueModule } from './queue/index.ts';
import { ExecuteRunProcessor } from './workflows/runs/jobs/execute-run.processor.ts';
import { RunsModule } from './workflows/runs/index.ts';

/** Root module of the worker process: the queue consumers, without HTTP. */
@Module({
  imports: [DatabaseModule, QueueModule, RunsModule],
  providers: [ExecuteRunProcessor],
})
export class WorkerModule {}
