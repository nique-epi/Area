import { randomUUID } from 'node:crypto';
import { type INestApplicationContext, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import { Queue } from 'bullmq';
import type { DetectedEvent } from '@/connectors/registry/index.ts';
import {
  EchoConnector,
  FakeConnectorsModule,
} from '@/connectors/registry/specs/fake-connectors.module.ts';
import { DatabaseModule, PrismaService } from '@/database/index.ts';
import { QueueModule } from '@/queue/index.ts';
import { InvalidDefinitionException } from '@/workflows/definitions/index.ts';
import { repeat } from '@/workflows/definitions/specs/echo-definition.fixture.ts';
import { PollingModule, PollingService } from '@/workflows/polling/index.ts';
import { POLLS_QUEUE } from '@/workflows/polling/jobs/index.ts';
import { PolledWorkflowRepo } from '@/workflows/polling/repos/polled-workflow.repo.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/index.ts';
import { WorkerModule } from '@/worker.module.ts';
import { truncateDatabase } from '@test/support/database.ts';

const RUN_DONE_TIMEOUT_MS = 10_000;

@Module({ imports: [WorkerModule, FakeConnectorsModule] })
class WorkerWithFakeConnectorsModule {}

const hello: DetectedEvent = {
  externalId: 'message-1',
  published: { text: 'hello' },
};
const again: DetectedEvent = {
  externalId: 'message-2',
  published: { text: 'again' },
};

const scoped = (event: DetectedEvent) =>
  expect.objectContaining({
    externalId: expect.stringMatching(
      new RegExp(`:${event.externalId}$`),
    ) as string,
    published: event.published,
  }) as DetectedEvent;

describe('polling', () => {
  let prisma: PrismaService;
  let polls: Queue;
  let runs: Queue;
  let api: TestingModule;
  let polling: PollingService;
  let echo: EchoConnector;
  let userId: string;
  let worker: INestApplicationContext | undefined;

  const startWorker = () =>
    NestFactory.createApplicationContext(WorkerWithFakeConnectorsModule);

  const workflow = async (data: { enabled?: boolean; definition?: object }) =>
    (
      await prisma.workflow.create({
        data: { userId, name: 'Polled', definition: repeat, ...data },
      })
    ).id;

  const watched = async () => {
    const workflowId = await workflow({});
    await polling.poll(workflowId);
    return workflowId;
  };

  const queuedRuns = async () =>
    (await runs.getJobs(['waiting'])).map(
      ({ data }) => data as { workflowId: string; event: DetectedEvent },
    );

  const scheduledIds = async () =>
    (await polls.getJobSchedulers()).map(({ key }) => key).toSorted();

  beforeAll(async () => {
    const connection = { url: process.env.REDIS_URL };
    polls = new Queue(POLLS_QUEUE, { connection });
    runs = new Queue(RUNS_QUEUE, { connection });
    api = await Test.createTestingModule({
      imports: [
        DatabaseModule,
        QueueModule,
        PollingModule,
        FakeConnectorsModule,
      ],
    }).compile();
    await api.init();
    prisma = api.get(PrismaService);
    polling = api.get(PollingService);
    echo = api.get(EchoConnector);
  });

  beforeEach(async () => {
    await polls.obliterate({ force: true });
    await runs.obliterate({ force: true });
    await truncateDatabase(prisma);
    echo.received.clear();
    userId = randomUUID();
    await prisma.user.create({
      data: { id: userId, name: 'Poll test', email: `${userId}@example.test` },
    });
  });

  afterEach(async () => {
    await worker?.close();
    worker = undefined;
  });

  afterAll(async () => {
    await polls.obliterate({ force: true });
    await runs.obliterate({ force: true });
    await polls.close();
    await runs.close();
    await api.close();
  });

  it('queues one run per event the trigger saw, with the event', async () => {
    const workflowId = await watched();
    echo.received.set('general', [hello, again]);

    await polling.poll(workflowId);

    expect(await queuedRuns()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ workflowId, event: scoped(hello) }),
        expect.objectContaining({ workflowId, event: scoped(again) }),
      ]),
    );
    expect(await queuedRuns()).toHaveLength(2);
  });

  it('asks the action with the parameters of the trigger', async () => {
    const workflowId = await watched();
    echo.received.set('another-channel', [again]);
    echo.received.set('general', [hello]);

    await polling.poll(workflowId);

    expect((await queuedRuns()).map(({ event }) => event.published)).toEqual([
      hello.published,
    ]);
  });

  it('records what the trigger already shows at the first poll, and runs only what comes after', async () => {
    const workflowId = await workflow({});
    echo.received.set('general', [hello]);

    await polling.poll(workflowId);
    expect(await queuedRuns()).toEqual([]);
    echo.received.set('general', [hello, again]);
    await polling.poll(workflowId);

    expect((await queuedRuns()).map(({ event }) => event.published)).toEqual([
      again.published,
    ]);
  });

  it('keeps the modification date of the workflow it starts to watch', async () => {
    const workflowId = await workflow({});
    const { updatedAt } = await prisma.workflow.findUniqueOrThrow({
      where: { id: workflowId },
    });

    await polling.poll(workflowId);

    expect(
      await prisma.workflow.findUniqueOrThrow({ where: { id: workflowId } }),
    ).toMatchObject({
      updatedAt,
      watchedTrigger: expect.any(String) as string,
    });
  });

  it('does not mark as watched a workflow modified since the poll read it', async () => {
    const workflowId = await workflow({});
    const read = await prisma.workflow.findUniqueOrThrow({
      where: { id: workflowId },
    });
    await prisma.workflow.update({
      where: { id: workflowId },
      data: { name: 'Renamed' },
    });

    await api
      .get(PolledWorkflowRepo, { strict: false })
      .watch(workflowId, read.updatedAt, 'scope');

    expect(
      await prisma.workflow.findUniqueOrThrow({ where: { id: workflowId } }),
    ).toMatchObject({ watchedTrigger: null });
  });

  it('starts over silently when the workflow is no longer marked as watched', async () => {
    const workflowId = await watched();
    await prisma.workflow.update({
      where: { id: workflowId },
      data: { watchedTrigger: null },
    });
    echo.received.set('general', [hello]);

    await polling.poll(workflowId);
    await polling.poll(workflowId);

    expect(await queuedRuns()).toEqual([]);
  });

  it('starts over silently when the trigger changes, then runs an event whose id the old trigger already gave', async () => {
    const workflowId = await watched();
    echo.received.set('general', [hello]);
    await polling.poll(workflowId);
    const [trigger, answer] = repeat.nodes;
    await prisma.workflow.update({
      where: { id: workflowId },
      data: {
        definition: {
          nodes: [
            { ...trigger, parameters: { channel: 'another-channel' } },
            answer,
          ],
        },
      },
    });
    await runs.obliterate({ force: true });

    await polling.poll(workflowId);
    expect(await queuedRuns()).toEqual([]);
    echo.received.set('another-channel', [hello]);
    await polling.poll(workflowId);

    expect((await queuedRuns()).map(({ event }) => event.published)).toEqual([
      hello.published,
    ]);
  });

  it('queues nothing for a disabled workflow and keeps its poll', async () => {
    const workflowId = await watched();
    await prisma.workflow.update({
      where: { id: workflowId },
      data: { enabled: false },
    });
    await polling.schedule(workflowId);
    echo.received.set('general', [hello]);

    await polling.poll(workflowId);

    expect(await queuedRuns()).toEqual([]);
    expect(await scheduledIds()).toEqual([workflowId]);
  });

  it('removes the poll of a workflow that no longer exists', async () => {
    const workflowId = randomUUID();
    await polling.schedule(workflowId);

    await polling.poll(workflowId);

    expect(await scheduledIds()).toEqual([]);
  });

  it('fails the poll of a stored definition the validation refuses', async () => {
    const workflowId = await workflow({ definition: { nodes: [] } });
    echo.received.set('general', [hello]);

    await expect(polling.poll(workflowId)).rejects.toBeInstanceOf(
      InvalidDefinitionException,
    );
    expect(await queuedRuns()).toEqual([]);
  });

  it('queues one run for an event two polls in a row saw, and only the new event after it', async () => {
    const workflowId = await watched();
    echo.received.set('general', [hello]);
    await polling.poll(workflowId);

    await polling.poll(workflowId);
    echo.received.set('general', [hello, again]);
    await polling.poll(workflowId);

    expect((await queuedRuns()).map(({ event }) => event.published)).toEqual(
      expect.arrayContaining([hello.published, again.published]),
    );
    expect(await queuedRuns()).toHaveLength(2);
    expect(await prisma.processedEvent.count({ where: { workflowId } })).toBe(
      2,
    );
  });

  it('queues nothing for a recorded event whose run already left the queue', async () => {
    const workflowId = await watched();
    echo.received.set('general', [hello]);
    await polling.poll(workflowId);
    await runs.obliterate({ force: true });

    await polling.poll(workflowId);

    expect(await queuedRuns()).toEqual([]);
  });

  it('queues a run for each workflow that saw the same event', async () => {
    const workflowIds = [await watched(), await watched()];
    echo.received.set('general', [hello]);

    for (const workflowId of workflowIds) {
      await polling.poll(workflowId);
    }

    expect((await queuedRuns()).map(({ workflowId }) => workflowId)).toEqual(
      expect.arrayContaining(workflowIds),
    );
    expect(await queuedRuns()).toHaveLength(2);
  });

  it('queues no second run when the worker died after queuing the run and before recording the event', async () => {
    const workflowId = await watched();
    echo.received.set('general', [hello]);
    await polling.poll(workflowId);
    await prisma.processedEvent.deleteMany();

    await polling.poll(workflowId);

    expect(await queuedRuns()).toHaveLength(1);
    expect(await prisma.processedEvent.count({ where: { workflowId } })).toBe(
      1,
    );
  });

  it('stores one run when the event is seen again after its run ended', async () => {
    worker = await startWorker();
    const workflowId = await watched();
    echo.received.set('general', [hello]);
    await polling.poll(workflowId);
    await vi.waitFor(
      async () => {
        expect(await prisma.workflowRun.findMany()).toEqual([
          expect.objectContaining({ workflowId, status: 'SUCCEEDED' }),
        ]);
      },
      { timeout: RUN_DONE_TIMEOUT_MS, interval: 100 },
    );

    await worker.close();
    worker = undefined;
    await prisma.processedEvent.deleteMany();
    await polling.poll(workflowId);

    expect(await queuedRuns()).toEqual([]);
    expect(await prisma.workflowRun.count()).toBe(1);
  });

  it('gives each enabled workflow exactly one poll when the worker starts, twice in a row', async () => {
    const enabled = [await workflow({}), await workflow({})].toSorted();
    await workflow({ enabled: false });

    worker = await startWorker();
    expect(await scheduledIds()).toEqual(enabled);
    await worker.close();
    worker = await startWorker();

    expect(await scheduledIds()).toEqual(enabled);
    await vi.waitFor(
      async () => {
        expect(
          await polls.getJobCounts('delayed', 'waiting', 'active'),
        ).toEqual({ delayed: enabled.length, waiting: 0, active: 0 });
      },
      { timeout: RUN_DONE_TIMEOUT_MS, interval: 100 },
    );
  });

  it('stores a run for an event the worker detects, and keeps no finished poll', async () => {
    worker = await startWorker();
    worker.get(EchoConnector).received.set('general', [hello]);
    const workflowId = await watched();

    await polling.schedule(workflowId);

    await vi.waitFor(
      async () => {
        expect(await prisma.workflowRun.findMany()).toEqual([
          expect.objectContaining({ workflowId, status: 'SUCCEEDED' }),
        ]);
      },
      { timeout: RUN_DONE_TIMEOUT_MS, interval: 100 },
    );
    expect(await polls.getCompletedCount()).toBe(0);
  });
});
