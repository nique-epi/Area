import { Module } from '@nestjs/common';
import { ConnectorsModule } from '@/connectors/connectors.module.ts';
import { DatabaseModule } from '@/database/index.ts';
import { QueueModule } from '@/queue/index.ts';
import { PollingModule } from '@/workflows/polling/index.ts';
import { PollTriggerProcessor } from '@/workflows/polling/jobs/poll-trigger.processor.ts';
import { ExecuteRunProcessor } from '@/workflows/runs/jobs/execute-run.processor.ts';
import { RunsModule } from '@/workflows/runs/index.ts';

/** Root module of the worker process: the queue consumers, without HTTP. */
@Module({
  imports: [
    DatabaseModule,
    QueueModule,
    RunsModule,
    PollingModule,
    ConnectorsModule,
  ],
  providers: [ExecuteRunProcessor, PollTriggerProcessor],
})
export class WorkerModule {}
