import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/index.js';
import { QueueModule } from './queue/index.js';
import { ExecuteRunProcessor } from './workflows/runs/jobs/execute-run.processor.js';
import { RunsModule } from './workflows/runs/index.js';

/** Root module of the worker process: the queue consumers, without HTTP. */
@Module({
  imports: [DatabaseModule, QueueModule, RunsModule],
  providers: [ExecuteRunProcessor],
})
export class WorkerModule {}
