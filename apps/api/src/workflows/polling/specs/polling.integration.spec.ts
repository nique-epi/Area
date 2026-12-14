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
import { RunError, WorkflowRunStatus } from '@/workflows/runs/index.ts';
import { WorkflowRunFixture } from '@/workflows/runs/specs/workflow-run.fixture.ts';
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
      ({ data }) =>
        data as { workflowId: string; trigger: DetectedEvent['published'] },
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
    echo.watched.length = 0;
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

  it('queues one run per event the trigger saw, with the values it publishes', async () => {
    const workflowId = await watched();
    echo.received.set('general', [hello, again]);

    await polling.poll(workflowId);

    expect(await queuedRuns()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ workflowId, trigger: hello.published }),
        expect.objectContaining({ workflowId, trigger: again.published }),
      ]),
    );
    expect(await queuedRuns()).toHaveLength(2);
  });

  it('asks the action with the parameters of the trigger', async () => {
    const workflowId = await watched();
    echo.received.set('another-channel', [again]);
    echo.received.set('general', [hello]);

    await polling.poll(workflowId);

    expect((await queuedRuns()).map(({ trigger }) => trigger)).toEqual([
      hello.published,
    ]);
  });

  it('asks the action for the owner of the workflow', async () => {
    const workflowId = await workflow({});

    await polling.poll(workflowId);

    expect(echo.watched).toEqual([
      {
        action: 'message_received',
        parameters: { channel: 'general' },
        userId,
      },
    ]);
  });

  it('records what the trigger already shows at the first poll, and runs only what comes after', async () => {
    const workflowId = await workflow({});
    echo.received.set('general', [hello]);

    await polling.poll(workflowId);
    expect(await queuedRuns()).toEqual([]);
    echo.received.set('general', [hello, again]);
    await polling.poll(workflowId);

    expect((await queuedRuns()).map(({ trigger }) => trigger)).toEqual([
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

    expect((await queuedRuns()).map(({ trigger }) => trigger)).toEqual([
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

    expect((await queuedRuns()).map(({ trigger }) => trigger)).toEqual(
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
    expect(worker.get(EchoConnector).sent).toEqual([
      expect.objectContaining({
        reaction: 'send_message',
        parameters: { channel: 'general', text: 'Heard hello' },
      }),
    ]);
    expect(await polls.getCompletedCount()).toBe(0);
  });

  describe('a trigger that cannot be read', () => {
    const refusal = new RunError(
      'GitHub found no such repository or issue for your account',
    );
    const unplugged = new RunError(
      'Connect GitHub in AREA before running this workflow',
    );

    const history = (workflowId: string) =>
      prisma.workflowRun.findMany({
        where: { workflowId },
        orderBy: [{ startedAt: 'asc' }, { id: 'asc' }],
      });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('writes one failed run on the trigger, with the message the owner may read', async () => {
      const workflowId = await workflow({});
      vi.spyOn(echo, 'detect').mockRejectedValue(refusal);

      await expect(polling.poll(workflowId)).rejects.toBe(refusal);
      await expect(polling.poll(workflowId)).rejects.toBe(refusal);

      expect(await history(workflowId)).toEqual([
        expect.objectContaining({
          status: WorkflowRunStatus.FAILED,
          failedNodeId: 'trigger',
          error: refusal.message,
        }),
      ]);
      const [run] = await history(workflowId);
      expect(run.endedAt).toEqual(run.startedAt);
    });

    it('writes a new line when the refusal changes', async () => {
      const workflowId = await workflow({});
      vi.spyOn(echo, 'detect')
        .mockRejectedValueOnce(refusal)
        .mockRejectedValueOnce(unplugged);

      await expect(polling.poll(workflowId)).rejects.toBe(refusal);
      await expect(polling.poll(workflowId)).rejects.toBe(unplugged);

      expect((await history(workflowId)).map(({ error }) => error)).toEqual([
        refusal.message,
        unplugged.message,
      ]);
    });

    it('writes the same refusal again once another run came after it', async () => {
      const workflowId = await workflow({});
      vi.spyOn(echo, 'detect').mockRejectedValue(refusal);
      await expect(polling.poll(workflowId)).rejects.toBe(refusal);
      await WorkflowRunFixture.create(prisma, {
        workflowId,
        endedAt: new Date(),
      });

      await expect(polling.poll(workflowId)).rejects.toBe(refusal);

      expect((await history(workflowId)).map(({ status }) => status)).toEqual([
        WorkflowRunStatus.FAILED,
        WorkflowRunStatus.SUCCEEDED,
        WorkflowRunStatus.FAILED,
      ]);
    });

    it('keeps the refusal when its run cannot be written', async () => {
      const workflowId = await workflow({});
      vi.spyOn(echo, 'detect').mockImplementation(async () => {
        await prisma.workflow.delete({ where: { id: workflowId } });
        throw refusal;
      });

      const failure = await polling
        .poll(workflowId)
        .catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(AggregateError);
      expect((failure as AggregateError).errors[0]).toBe(refusal);
    });

    it('writes nothing for an error the owner cannot act on', async () => {
      const workflowId = await workflow({});
      vi.spyOn(echo, 'detect').mockRejectedValue(new Error('socket hang up'));

      await expect(polling.poll(workflowId)).rejects.toThrow('socket hang up');

      expect(await history(workflowId)).toEqual([]);
    });
  });
});
