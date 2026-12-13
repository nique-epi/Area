import type { INestApplicationContext } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Queue } from 'bullmq';
import request from 'supertest';
import type { RequestProblem } from '@/app.validation.ts';
import { FakeConnectorsModule } from '@/connectors/registry/specs/fake-connectors.module.ts';
import { PrismaService } from '@/database/index.ts';
import { repeat } from '@/workflows/definitions/specs/echo-definition.fixture.ts';
import type {
  WorkflowDto,
  WorkflowRunListDto,
} from '@/workflows/library/validators/library.dto.ts';
import { RunsService } from '@/workflows/runs/index.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/index.ts';
import { urgentIssue } from '@/workflows/runs/specs/issue-definition.fixture.ts';
import { RunConnectorsModule } from '@/workflows/runs/specs/run-connectors.module.ts';
import { WorkflowRunFixture } from '@/workflows/runs/specs/workflow-run.fixture.ts';
import { WorkerModule } from '@/worker.module.ts';
import {
  createAuthTestApp,
  deleteUser,
  signInVerifiedUser,
  uniqueEmail,
} from '@test/test-helpers/auth-app.test-helper.ts';

const RUN_DONE_TIMEOUT_MS = 10_000;

const YEAR_ZERO_CURSOR = Buffer.from(
  JSON.stringify([
    '0000-01-01T00:00:00.000Z',
    '0193b1f0-7c2a-7d3e-8f10-1a2b3c4d5e6f',
  ]),
).toString('base64url');

type Refusal = { problems: RequestProblem[] };

describe('workflow runs (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let queue: Queue;
  let worker: INestApplicationContext | undefined;
  let owner: { cookie: string; userId: string };
  let stranger: { cookie: string; userId: string };
  const ownerEmail = uniqueEmail();
  const strangerEmail = uniqueEmail();

  const http = () => request(app.getHttpServer());
  const workflow = async (definition: object = repeat): Promise<WorkflowDto> =>
    (
      await http()
        .post('/workflows')
        .set('Cookie', owner.cookie)
        .send({ name: 'History', definition, enabled: false })
        .expect(201)
    ).body as WorkflowDto;
  const history = (id: string, cookie = owner.cookie, query = '') =>
    http().get(`/workflows/${id}/runs${query}`).set('Cookie', cookie);

  beforeAll(async () => {
    app = await createAuthTestApp([FakeConnectorsModule, RunConnectorsModule]);
    prisma = app.get(PrismaService);
    queue = new Queue(RUNS_QUEUE, {
      connection: { url: process.env.REDIS_URL },
    });
    await queue.obliterate({ force: true });
    owner = await signInVerifiedUser(app, ownerEmail);
    stranger = await signInVerifiedUser(app, strangerEmail);
  });

  afterEach(async () => {
    await worker?.close();
    worker = undefined;
  });

  afterAll(async () => {
    await queue.obliterate({ force: true });
    await queue.close();
    await deleteUser(app, ownerEmail);
    await deleteUser(app, strangerEmail);
    await app.close();
  });

  it('finds in the history a run the worker executed', async () => {
    const { id } = await workflow(urgentIssue);
    const runId = await app
      .get(RunsService)
      .enqueue(id, { title: 'URGENT: database down', number: 42 });

    worker = await Test.createTestingModule({
      imports: [WorkerModule, RunConnectorsModule],
    }).compile();
    await worker.init();

    await vi.waitFor(
      async () => {
        const { runs } = (await history(id).expect(200))
          .body as WorkflowRunListDto;
        expect(runs).toHaveLength(1);
        expect(runs[0]).toMatchObject({
          id: runId,
          status: 'SUCCEEDED',
          error: null,
          failedNodeId: null,
        });
        expect(runs[0].endedAt).not.toBeNull();
      },
      { timeout: RUN_DONE_TIMEOUT_MS, interval: 100 },
    );
  });

  it('shows a failed run with its error and the node it stopped on', async () => {
    const { id } = await workflow();
    await WorkflowRunFixture.create(prisma, {
      workflowId: id,
      status: 'FAILED',
      endedAt: new Date(),
      error: 'reaction refused',
      failedNodeId: 'alert',
    });

    const { runs } = (await history(id).expect(200)).body as WorkflowRunListDto;

    expect(runs).toEqual([
      expect.objectContaining({
        status: 'FAILED',
        error: 'reaction refused',
        failedNodeId: 'alert',
      }),
    ]);
  });

  it('follows nextCursor to the older runs, then ends with a null cursor', async () => {
    const { id } = await workflow();
    for (const hour of ['07', '08', '09']) {
      await WorkflowRunFixture.create(prisma, {
        workflowId: id,
        startedAt: new Date(`2026-12-01T${hour}:00:00Z`),
      });
    }

    const first = (await history(id, owner.cookie, '?limit=2').expect(200))
      .body as WorkflowRunListDto;
    const second = (
      await history(
        id,
        owner.cookie,
        `?limit=2&cursor=${first.nextCursor}`,
      ).expect(200)
    ).body as WorkflowRunListDto;

    expect(first.runs).toHaveLength(2);
    expect(second.runs).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    expect(
      [...first.runs, ...second.runs].map(({ startedAt }) => startedAt),
    ).toEqual([
      '2026-12-01T09:00:00.000Z',
      '2026-12-01T08:00:00.000Z',
      '2026-12-01T07:00:00.000Z',
    ]);
  });

  it('answers 404 to another user who asks for the history', async () => {
    const { id } = await workflow();
    await WorkflowRunFixture.create(prisma, { workflowId: id });

    await history(id, stranger.cookie).expect(404);
  });

  it.each([
    ['?limit=0', 'limit'],
    ['?limit=101', 'limit'],
    ['?cursor=not-a-cursor', 'cursor'],
    [`?cursor=${YEAR_ZERO_CURSOR}`, 'cursor'],
  ])('refuses %s with 400 and says where', async (query, path) => {
    const { id } = await workflow();

    const response = await history(id, owner.cookie, query).expect(400);

    expect((response.body as Refusal).problems.map((p) => p.path)).toEqual([
      path,
    ]);
  });

  it('refuses a misspelled query key with 400 instead of reading the first page', async () => {
    const { id } = await workflow();

    const response = await history(id, owner.cookie, '?cursr=abc').expect(400);

    expect((response.body as Refusal).problems[0].message).toContain('cursr');
  });

  it('accepts the largest page', async () => {
    const { id } = await workflow();

    await history(id, owner.cookie, '?limit=100').expect(200);
  });

  it('answers 400 to an id that is not a UUID and 401 without a session', async () => {
    await history('not-a-uuid').expect(400);
    await http()
      .get(`/workflows/${(await workflow()).id}/runs`)
      .expect(401);
  });
});
