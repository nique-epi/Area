import { randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { Queue } from 'bullmq';
import { DatabaseModule, PrismaService } from '@/database/index.ts';
import { QueueModule } from '@/queue/index.ts';
import type { WorkflowDefinition } from '@/workflows/definitions/index.ts';
import { RUN_INTERNAL_ERROR_MESSAGE } from '@/workflows/runs/constants/runs.constants.ts';
import { RunsModule, RunsService } from '@/workflows/runs/index.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/index.ts';
import { urgentIssue } from '@/workflows/runs/specs/issue-definition.fixture.ts';
import {
  ChatConnector,
  RunConnectorsModule,
  TrackerConnector,
} from '@/workflows/runs/specs/run-connectors.module.ts';
import {
  UserFixture,
  WorkflowFixture,
} from '@/workflows/runs/specs/workflow-run.fixture.ts';
import { WorkerModule } from '@/worker.module.ts';
import { truncateDatabase } from '@test/support/database.ts';

const RUNS_DONE_TIMEOUT_MS = 10_000;

const urgent = { title: 'URGENT: database down', number: 42 };

const towards = (channel: string): WorkflowDefinition => ({
  nodes: urgentIssue.nodes.map((node) =>
    node.type === 'reaction' && node.id === 'alert'
      ? { ...node, parameters: { ...node.parameters, channel } }
      : node,
  ),
});

describe('worker', () => {
  let prisma: PrismaService;
  let queue: Queue;
  let api: TestingModule;
  let runs: RunsService;
  let userId: string;
  let workflowId: string;
  let worker: TestingModule | undefined;

  const boot = async (
    ...imports: NonNullable<
      Parameters<typeof Test.createTestingModule>[0]['imports']
    >
  ) => {
    const moduleRef = await Test.createTestingModule({ imports }).compile();
    await moduleRef.init();
    return moduleRef;
  };

  const startWorker = () => boot(WorkerModule, RunConnectorsModule);

  const runsOf = (ids: string[]) =>
    prisma.workflowRun.findMany({ where: { id: { in: ids } } });

  const workflowWith = async (definition: object) =>
    (await WorkflowFixture.create(prisma, { userId, definition })).id;

  const ended = (runId: string) =>
    vi.waitFor(
      async () => {
        const [run] = await runsOf([runId]);
        expect(run?.endedAt).toBeInstanceOf(Date);
        return run;
      },
      { timeout: RUNS_DONE_TIMEOUT_MS, interval: 100 },
    );

  beforeAll(async () => {
    queue = new Queue(RUNS_QUEUE, {
      connection: { url: process.env.REDIS_URL },
    });
    api = await boot(
      DatabaseModule,
      QueueModule,
      RunsModule,
      RunConnectorsModule,
    );
    prisma = api.get(PrismaService);
    runs = api.get(RunsService);
  });

  beforeEach(async () => {
    await queue.obliterate({ force: true });
    await truncateDatabase(prisma);
    userId = (await UserFixture.create(prisma)).id;
    workflowId = await workflowWith(urgentIssue);
  });

  afterEach(async () => {
    await worker?.close();
    worker = undefined;
  });

  afterAll(async () => {
    await queue.obliterate({ force: true });
    await queue.close();
    await api.close();
  });

  it('queues the run and answers before any worker executes it', async () => {
    const runId = await runs.enqueue(workflowId, urgent);

    expect(await queue.getJobState(runId)).toBe('waiting');
    expect(await runsOf([runId])).toEqual([]);
  });

  it('runs every job queued while the worker was stopped once it starts again', async () => {
    worker = await startWorker();
    await worker.close();
    const queued = [
      await runs.enqueue(workflowId, urgent),
      await runs.enqueue(workflowId, urgent),
      await runs.enqueue(workflowId, urgent),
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
    const job = { runId: randomUUID(), workflowId, trigger: urgent };
    await runs.execute(job);

    await runs.execute(job);

    const stored = await runsOf([job.runId]);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ workflowId, status: 'SUCCEEDED' });
    expect(stored[0].endedAt).toBeInstanceOf(Date);
  });

  it('sends the alert then the comment for the owner when the issue is urgent', async () => {
    worker = await startWorker();

    const run = await ended(await runs.enqueue(workflowId, urgent));

    expect(run).toMatchObject({
      status: 'SUCCEEDED',
      error: null,
      failedNodeId: null,
    });
    expect(worker.get(ChatConnector).calls).toEqual([
      {
        reaction: 'send_message',
        parameters: {
          channel: 'alerts',
          text: 'Issue URGENT: database down',
        },
        userId,
      },
    ]);
    expect(worker.get(TrackerConnector).calls).toEqual([
      {
        reaction: 'comment',
        parameters: { issue: 42, text: 'Alert sent as m-1' },
        userId,
      },
    ]);
  });

  it('takes the other branch and sends no alert when the issue is not urgent', async () => {
    worker = await startWorker();

    const run = await ended(
      await runs.enqueue(workflowId, { title: 'Fix a typo', number: 7 }),
    );

    expect(run).toMatchObject({ status: 'SUCCEEDED' });
    expect(worker.get(ChatConnector).calls).toEqual([]);
    expect(worker.get(TrackerConnector).calls).toEqual([
      {
        reaction: 'comment',
        parameters: { issue: 7, text: 'Not urgent' },
        userId,
      },
    ]);
  });

  it('records the node and the message of a reaction that fails and calls none after it', async () => {
    worker = await startWorker();
    const closed = await workflowWith(towards(ChatConnector.CLOSED_CHANNEL));

    const run = await ended(await runs.enqueue(closed, urgent));

    expect(run).toMatchObject({
      status: 'FAILED',
      failedNodeId: 'alert',
      error: 'the channel is closed',
    });
    expect(worker.get(TrackerConnector).calls).toEqual([]);
  });

  it('records the node and hides the message of a reaction that fails on an unexpected error', async () => {
    worker = await startWorker();
    const broken = await workflowWith(towards(ChatConnector.BROKEN_CHANNEL));

    const run = await ended(await runs.enqueue(broken, urgent));

    expect(run).toMatchObject({
      status: 'FAILED',
      failedNodeId: 'alert',
      error: RUN_INTERNAL_ERROR_MESSAGE,
    });
    expect(worker.get(TrackerConnector).calls).toEqual([]);
  });

  it('records a failed run without a node when the stored definition is no longer valid', async () => {
    worker = await startWorker();
    const invalid = await workflowWith({});

    const run = await ended(await runs.enqueue(invalid, urgent));

    expect(run).toMatchObject({
      status: 'FAILED',
      failedNodeId: null,
      error: 'the workflow definition is invalid',
    });
  });

  it('fails the run on a substituted value of another type than its parameter declares', async () => {
    worker = await startWorker();

    const run = await ended(
      await runs.enqueue(workflowId, { title: 'Fix a typo', number: 'seven' }),
    );

    expect(run).toMatchObject({
      status: 'FAILED',
      failedNodeId: 'label',
      error: 'the parameter "issue" expects the type integer, got string',
    });
    expect(worker.get(TrackerConnector).calls).toEqual([]);
  });
});
