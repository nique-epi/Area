import { randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseModule, PrismaService } from '@/database/index.ts';
import { QueueModule } from '@/queue/index.ts';
import { RUN_INTERNAL_ERROR_MESSAGE } from '@/workflows/runs/constants/runs.constants.ts';
import {
  ExecutorService,
  RunError,
  RunsModule,
  RunsService,
} from '@/workflows/runs/index.ts';
import {
  WorkflowFixture,
  WorkflowRunFixture,
} from '@/workflows/runs/specs/workflow-run.fixture.ts';
import { truncateDatabase } from '@test/support/database.ts';

const SAME_START = new Date('2026-12-01T08:00:00.000Z');

describe('run history', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let runs: RunsService;
  let executor: { run: ReturnType<typeof vi.fn> };
  let workflowId: string;

  const runAt = (startedAt: Date) =>
    WorkflowRunFixture.create(prisma, { workflowId, startedAt });
  const storedRun = (id: string) =>
    prisma.workflowRun.findUniqueOrThrow({ where: { id } });

  beforeAll(async () => {
    executor = { run: vi.fn() };
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule, QueueModule, RunsModule],
    })
      .overrideProvider(ExecutorService)
      .useValue(executor)
      .compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
    runs = moduleRef.get(RunsService);
  });

  beforeEach(async () => {
    executor.run.mockReset().mockResolvedValue(undefined);
    await truncateDatabase(prisma);
    workflowId = (await WorkflowFixture.create(prisma)).id;
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  describe('recording', () => {
    it('records a run whose execution returns as succeeded, without error', async () => {
      const runId = randomUUID();

      await runs.execute({ runId, workflowId, trigger: {} });

      const stored = await prisma.workflowRun.findUniqueOrThrow({
        where: { id: runId },
      });
      expect(stored).toMatchObject({ status: 'SUCCEEDED', error: null });
      expect(stored.endedAt).toBeInstanceOf(Date);
    });

    it('records a run whose execution throws as failed, with its error and end date, and rethrows', async () => {
      const failure = new RunError('reaction refused');
      executor.run.mockRejectedValue(failure);
      const runId = randomUUID();

      await expect(
        runs.execute({ runId, workflowId, trigger: {} }),
      ).rejects.toBe(failure);

      const stored = await storedRun(runId);
      expect(stored).toMatchObject({
        status: 'FAILED',
        error: 'reaction refused',
      });
      expect(stored.endedAt).toBeInstanceOf(Date);
    });

    it('records an internal error with the internal error text, never its details', async () => {
      executor.run.mockRejectedValue(
        new Error('Invalid `prisma.x()` invocation in /app/src/runs.ts:12'),
      );
      const runId = randomUUID();

      await expect(
        runs.execute({ runId, workflowId, trigger: {} }),
      ).rejects.toThrow();

      expect(await storedRun(runId)).toMatchObject({
        status: 'FAILED',
        error: RUN_INTERNAL_ERROR_MESSAGE,
      });
    });

    it('records a failure whose message holds a null character', async () => {
      executor.run.mockRejectedValue(new RunError('a\u0000b'));
      const runId = randomUUID();

      await expect(
        runs.execute({ runId, workflowId, trigger: {} }),
      ).rejects.toThrow();

      expect(await storedRun(runId)).toMatchObject({
        status: 'FAILED',
        error: 'ab',
      });
    });

    it('keeps a run succeeded when a parallel execution of the same job fails afterwards', async () => {
      let failFirst: (error: Error) => void = () => undefined;
      executor.run
        .mockReturnValueOnce(
          new Promise<void>((_resolve, reject) => {
            failFirst = reject;
          }),
        )
        .mockResolvedValueOnce(undefined);
      const job = { runId: randomUUID(), workflowId, trigger: {} };
      const first = runs.execute(job);
      await vi.waitFor(() => expect(executor.run).toHaveBeenCalledTimes(1));

      await runs.execute(job);
      failFirst(new RunError('late failure'));

      await expect(first).rejects.toThrow('late failure');
      expect(await storedRun(job.runId)).toMatchObject({
        status: 'SUCCEEDED',
        error: null,
      });
    });

    it('does not execute again a run that already finished', async () => {
      const job = { runId: randomUUID(), workflowId, trigger: {} };
      await runs.execute(job);
      executor.run.mockRejectedValue(new RunError('second execution'));

      await runs.execute(job);

      expect(executor.run).toHaveBeenCalledTimes(1);
      expect(await storedRun(job.runId)).toMatchObject({
        status: 'SUCCEEDED',
      });
    });
  });

  describe('pages', () => {
    it('answers an empty page for a workflow that never ran', async () => {
      expect(await runs.listOf(workflowId, 2)).toEqual({
        runs: [],
        next: null,
      });
    });

    it('gives no next page when the runs fill the page exactly', async () => {
      await runAt(new Date('2026-12-01T08:00:00Z'));
      await runAt(new Date('2026-12-01T09:00:00Z'));

      const page = await runs.listOf(workflowId, 2);

      expect(page.runs).toHaveLength(2);
      expect(page.next).toBeNull();
    });

    it('reads every run once, newest first and the higher id first on a tie, across pages', async () => {
      const oldest = await runAt(new Date('2026-12-01T07:00:00Z'));
      const twins = [await runAt(SAME_START), await runAt(SAME_START)]
        .map(({ id }) => id)
        .sort()
        .reverse();
      const newest = await runAt(new Date('2026-12-01T09:00:00Z'));

      const first = await runs.listOf(workflowId, 2);
      const second = await runs.listOf(workflowId, 2, first.next ?? undefined);

      expect(first.runs.map(({ id }) => id)).toEqual([newest.id, twins[0]]);
      expect(second.runs.map(({ id }) => id)).toEqual([twins[1], oldest.id]);
      expect(second.next).toBeNull();
    });

    it('never lists the runs of another workflow', async () => {
      await WorkflowRunFixture.create(prisma);

      expect((await runs.listOf(workflowId, 10)).runs).toEqual([]);
    });
  });
});
