import { randomUUID } from 'node:crypto';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import { Queue } from 'bullmq';
import { PrismaClient } from '../generated/prisma/client.js';
import { DatabaseModule } from '../src/database/index.js';
import { QueueModule } from '../src/queue/index.js';
import { RunsModule, RunsService } from '../src/workflows/runs/index.js';
import { RUNS_QUEUE } from '../src/workflows/runs/jobs/index.js';
import { WorkerModule } from '../src/worker.module.js';

const RUNS_DONE_TIMEOUT_MS = 10_000;

describe('worker (e2e)', () => {
  let prisma: PrismaClient;
  let queue: Queue;
  let api: TestingModule;
  let runs: RunsService;
  let userId: string;
  let workflowId: string;
  let worker: INestApplicationContext | undefined;

  const startWorker = () => NestFactory.createApplicationContext(WorkerModule);

  const runsOf = (ids: string[]) =>
    prisma.workflowRun.findMany({ where: { id: { in: ids } } });

  beforeAll(async () => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
    queue = new Queue(RUNS_QUEUE, {
      connection: { url: process.env.REDIS_URL },
    });

    userId = randomUUID();
    await prisma.user.create({
      data: {
        id: userId,
        name: 'Worker test',
        email: `${userId}@example.test`,
      },
    });
    const workflow = await prisma.workflow.create({
      data: { userId, name: 'Worker test', definition: {} },
    });
    workflowId = workflow.id;

    api = await Test.createTestingModule({
      imports: [DatabaseModule, QueueModule, RunsModule],
    }).compile();
    await api.init();
    runs = api.get(RunsService);
  });

  beforeEach(async () => {
    await queue.obliterate({ force: true });
  });

  afterEach(async () => {
    await worker?.close();
    worker = undefined;
  });

  afterAll(async () => {
    await api.close();
    await queue.obliterate({ force: true });
    await queue.close();
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it('queues the run and answers before any worker executes it', async () => {
    const runId = await runs.enqueue(workflowId);

    expect(await queue.getJobState(runId)).toBe('waiting');
    expect(await runsOf([runId])).toEqual([]);
  });

  it('runs every job queued while the worker was stopped once it starts again', async () => {
    worker = await startWorker();
    await worker.close();
    const queued = [
      await runs.enqueue(workflowId),
      await runs.enqueue(workflowId),
      await runs.enqueue(workflowId),
    ];

    worker = await startWorker();

    await vi.waitFor(
      async () => {
        const stored = await runsOf(queued);
        expect(stored).toHaveLength(queued.length);
        for (const run of stored) {
          expect(run).toMatchObject({ workflowId, status: 'SUCCEEDED' });
          expect(run.endedAt).toBeInstanceOf(Date);
        }
      },
      { timeout: RUNS_DONE_TIMEOUT_MS, interval: 100 },
    );
  });

  it('keeps a single run when the same job is executed again after a worker died', async () => {
    const job = { runId: randomUUID(), workflowId };
    await runs.execute(job);

    await runs.execute(job);

    const stored = await runsOf([job.runId]);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ workflowId, status: 'SUCCEEDED' });
    expect(stored[0].endedAt).toBeInstanceOf(Date);
  });
});
