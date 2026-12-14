import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { BullBoardModule } from '@bull-board/nestjs';
import { Module } from '@nestjs/common';
import {
  JOBS_MONITOR_ROUTE,
  MONITORED_QUEUES,
} from '@/jobs-monitor/constants/jobs-monitor.constants.ts';
import { PollingQueueModule } from '@/workflows/polling/jobs/index.ts';
import { RunsQueueModule } from '@/workflows/runs/jobs/index.ts';

/** Serves the Bull Board dashboard of the BullMQ queues at `/tasks`. */
@Module({
  imports: [
    RunsQueueModule,
    PollingQueueModule,
    BullBoardModule.forRoot({
      route: JOBS_MONITOR_ROUTE,
      adapter: ExpressAdapter,
    }),
    ...MONITORED_QUEUES.map((name) =>
      BullBoardModule.forFeature({ name, adapter: BullMQAdapter }),
    ),
  ],
})
export class JobsMonitorModule {}
