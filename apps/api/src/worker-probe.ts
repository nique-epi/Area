import { setTimeout } from 'node:timers/promises';
import { Queue } from 'bullmq';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/constants.ts';

const WORKER_PROBE_DEADLINE_MS = 2000;

const queue = new Queue(RUNS_QUEUE, {
  connection: { url: process.env.REDIS_URL },
});
const workers = await Promise.race([
  queue.getWorkersCount(),
  setTimeout(WORKER_PROBE_DEADLINE_MS, 0),
]).catch(() => 0);
process.exit(workers > 0 ? 0 : 1);
