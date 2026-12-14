import { POLLS_QUEUE } from '@/workflows/polling/jobs/index.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/index.ts';

export const JOBS_MONITOR_ROUTE = '/tasks';

export const MONITORED_QUEUES = [RUNS_QUEUE, POLLS_QUEUE] as const;
