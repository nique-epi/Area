import type { NestExpressApplication } from '@nestjs/platform-express';
import { Queue } from 'bullmq';
import request from 'supertest';
import type { RequestProblem } from '@/app.validation.ts';
import { FakeConnectorsModule } from '@/connectors/registry/specs/fake-connectors.module.ts';
import { PrismaService } from '@/database/index.ts';
import { repeat } from '@/workflows/definitions/specs/echo-definition.fixture.ts';
import type { WorkflowDto } from '@/workflows/library/validators/library.dto.ts';
import { POLLS_QUEUE } from '@/workflows/polling/jobs/index.ts';
import {
  createAuthTestApp,
  deleteUser,
  signInVerifiedUser,
  uniqueEmail,
} from '@test/test-helpers/auth-app.test-helper.ts';

const unknownKey = {
  nodes: [
    repeat.nodes[0],
    {
      ...repeat.nodes[1],
      parameters: { channel: 'general', text: '{{ trigger.author }}' },
    },
  ],
};

type Refusal = { problems: RequestProblem[] };

describe('workflows (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let polls: Queue;
  let owner: { cookie: string; userId: string };
  let stranger: { cookie: string; userId: string };
  const ownerEmail = uniqueEmail();
  const strangerEmail = uniqueEmail();

  const http = () => request(app.getHttpServer());
  const create = (body: object) =>
    http().post('/workflows').set('Cookie', owner.cookie).send(body);
  const created = async (body: object): Promise<WorkflowDto> =>
    (await create(body).expect(201)).body as WorkflowDto;
  const scheduled = async (id: string) =>
    (await polls.getJobScheduler(id)) !== undefined;

  beforeAll(async () => {
    app = await createAuthTestApp([FakeConnectorsModule]);
    prisma = app.get(PrismaService);
    polls = new Queue(POLLS_QUEUE, {
      connection: { url: process.env.REDIS_URL },
    });
    owner = await signInVerifiedUser(app, ownerEmail);
    stranger = await signInVerifiedUser(app, strangerEmail);
  });

  afterAll(async () => {
    await polls.obliterate({ force: true });
    await polls.close();
    await deleteUser(app, ownerEmail);
    await deleteUser(app, strangerEmail);
    await app.close();
  });

  it('creates a workflow, points Location at it and schedules its polling', async () => {
    const response = await create({ name: 'Echo', definition: repeat }).expect(
      201,
    );
    const workflow = response.body as WorkflowDto;

    expect(workflow).toMatchObject({
      name: 'Echo',
      definition: repeat,
      enabled: true,
    });
    expect(response.headers.location).toBe(`/workflows/${workflow.id}`);
    expect(await scheduled(workflow.id)).toBe(true);
  });

  it('lists, reads, renames and deletes its own workflow', async () => {
    const workflow = await created({
      name: 'Draft',
      definition: repeat,
      enabled: false,
    });

    const list = await http()
      .get('/workflows')
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(
      (list.body as { workflows: WorkflowDto[] }).workflows.map(({ id }) => id),
    ).toContain(workflow.id);
    await http()
      .get(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .expect(200);
    const renamed = await http()
      .patch(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .send({ name: 'Renamed' })
      .expect(200);
    expect(renamed.body as WorkflowDto).toMatchObject({
      name: 'Renamed',
      definition: repeat,
      enabled: false,
    });
    expect(await scheduled(workflow.id)).toBe(false);
    await http()
      .delete(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .expect(204);
    await http()
      .get(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .expect(404);
  });

  it('lists the newest workflow first, and the higher id first when two were created together', async () => {
    const draft = { definition: repeat, enabled: false };
    const oldest = await created({ ...draft, name: 'Oldest' });
    const twins = [
      await created({ ...draft, name: 'Twin' }),
      await created({ ...draft, name: 'Other twin' }),
    ].map(({ id }) => id);
    await prisma.workflow.update({
      where: { id: oldest.id },
      data: { createdAt: new Date('2099-01-01T00:00:00Z') },
    });
    await prisma.workflow.updateMany({
      where: { id: { in: twins } },
      data: { createdAt: new Date('2099-01-02T00:00:00Z') },
    });

    const list = await http()
      .get('/workflows')
      .set('Cookie', owner.cookie)
      .expect(200);

    const ids = (list.body as { workflows: WorkflowDto[] }).workflows.map(
      ({ id }) => id,
    );
    expect(ids.slice(0, 3)).toEqual([...twins.sort().reverse(), oldest.id]);
  });

  it('refuses a definition with 400, says why and saves nothing', async () => {
    const before = await prisma.workflow.count();

    const response = await create({
      name: 'Broken',
      definition: unknownKey,
    }).expect(400);

    expect((response.body as Refusal).problems).toEqual([
      {
        path: 'definition.nodes.1.parameters.text',
        message: '"trigger" does not publish "author"',
      },
    ]);
    expect(await prisma.workflow.count()).toBe(before);
  });

  it('refuses an empty name with 400 in the same shape', async () => {
    const response = await create({ name: ' ', definition: repeat }).expect(
      400,
    );

    expect((response.body as Refusal).problems.map(({ path }) => path)).toEqual(
      ['name'],
    );
  });

  it('refuses a definition change on PATCH and keeps the stored one', async () => {
    const workflow = await created({ name: 'Kept', definition: repeat });

    await http()
      .patch(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .send({ definition: unknownKey })
      .expect(400);

    const stored = await prisma.workflow.findUniqueOrThrow({
      where: { id: workflow.id },
    });
    expect(stored.definition).toEqual(repeat);
  });

  it('answers 404 to another user on read, change and delete, and changes nothing', async () => {
    const workflow = await created({ name: 'Mine', definition: repeat });

    await http()
      .get(`/workflows/${workflow.id}`)
      .set('Cookie', stranger.cookie)
      .expect(404);
    await http()
      .patch(`/workflows/${workflow.id}`)
      .set('Cookie', stranger.cookie)
      .send({ enabled: false })
      .expect(404);
    await http()
      .delete(`/workflows/${workflow.id}`)
      .set('Cookie', stranger.cookie)
      .expect(404);
    const list = await http()
      .get('/workflows')
      .set('Cookie', stranger.cookie)
      .expect(200);

    expect(list.body).toEqual({ workflows: [] });
    expect(
      await prisma.workflow.findUniqueOrThrow({ where: { id: workflow.id } }),
    ).toMatchObject({ enabled: true });
    expect(await scheduled(workflow.id)).toBe(true);
  });

  it('starts the watch of the trigger over when a workflow is turned on or off, not when it is renamed or sent the state it has', async () => {
    const workflow = await created({ name: 'Watched', definition: repeat });
    const watch = () =>
      prisma.workflow.update({
        where: { id: workflow.id },
        data: { watchedTrigger: 'scope' },
      });
    const patch = (body: object) =>
      http()
        .patch(`/workflows/${workflow.id}`)
        .set('Cookie', owner.cookie)
        .send(body)
        .expect(200);
    const watched = async () =>
      (await prisma.workflow.findUniqueOrThrow({ where: { id: workflow.id } }))
        .watchedTrigger;

    await watch();
    await patch({ name: 'Renamed' });
    expect(await watched()).toBe('scope');
    await patch({ name: 'Kept on', enabled: true });
    expect(await watched()).toBe('scope');
    await patch({ name: 'Turned off', enabled: false });
    expect(await watched()).toBeNull();
    await patch({ enabled: true });
    await watch();
    await patch({ enabled: false });
    expect(await watched()).toBeNull();
    await watch();
    await patch({ enabled: true });
    expect(await watched()).toBeNull();
  });

  it('removes the polling when disabled and adds it back when enabled', async () => {
    const workflow = await created({ name: 'Toggle', definition: repeat });
    const toggle = (enabled: boolean) =>
      http()
        .patch(`/workflows/${workflow.id}`)
        .set('Cookie', owner.cookie)
        .send({ enabled })
        .expect(200);

    await toggle(false);
    expect(await scheduled(workflow.id)).toBe(false);
    await toggle(true);
    expect(await scheduled(workflow.id)).toBe(true);
  });

  it('keeps the modification date when only the state changes, and moves it on a rename', async () => {
    const workflow = await created({ name: 'Dated', definition: repeat });
    const patch = async (body: object): Promise<WorkflowDto> =>
      (
        await http()
          .patch(`/workflows/${workflow.id}`)
          .set('Cookie', owner.cookie)
          .send(body)
          .expect(200)
      ).body as WorkflowDto;

    const disabled = await patch({ enabled: false });
    expect(disabled).toMatchObject({
      enabled: false,
      updatedAt: workflow.updatedAt,
    });
    const enabled = await patch({ enabled: true });
    expect(enabled).toMatchObject({
      enabled: true,
      updatedAt: workflow.updatedAt,
    });

    const modified = (body: WorkflowDto) => new Date(body.updatedAt).getTime();
    const renamed = await patch({ name: 'Renamed', enabled: false });
    expect(modified(renamed)).toBeGreaterThan(modified(workflow));
    const redefined = await patch({ definition: repeat });
    expect(modified(redefined)).toBeGreaterThan(modified(renamed));
  });

  it('keeps the date of a rename that lands while the state changes', async () => {
    const workflow = await created({ name: 'Raced', definition: repeat });

    const { renamed, toggling } = await prisma.$transaction(async (tx) => {
      const renamed = await tx.workflow.update({
        where: { id: workflow.id },
        data: { name: 'Renamed meanwhile' },
      });
      const toggling = http()
        .patch(`/workflows/${workflow.id}`)
        .set('Cookie', owner.cookie)
        .send({ enabled: false })
        .expect(200)
        .then(({ body }) => body as WorkflowDto);
      await vi.waitFor(async () => {
        const [{ blocked }] = await prisma.$queryRaw<{ blocked: boolean }[]>`
          SELECT EXISTS (SELECT 1 FROM pg_locks WHERE NOT granted) AS blocked`;
        expect(blocked).toBe(true);
      });
      return { renamed, toggling: { answer: toggling } };
    });

    expect(await toggling.answer).toMatchObject({
      name: 'Renamed meanwhile',
      enabled: false,
      updatedAt: renamed.updatedAt.toISOString(),
    });
  });

  it('removes a polling left behind when a disabled workflow is disabled again', async () => {
    const workflow = await created({
      name: 'Stale',
      definition: repeat,
      enabled: false,
    });
    await polls.upsertJobScheduler(workflow.id, { every: 60_000 });

    await http()
      .patch(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .send({ enabled: false })
      .expect(200);

    expect(await scheduled(workflow.id)).toBe(false);
  });

  it('removes the polling of a deleted workflow', async () => {
    const workflow = await created({ name: 'Gone', definition: repeat });

    await http()
      .delete(`/workflows/${workflow.id}`)
      .set('Cookie', owner.cookie)
      .expect(204);

    expect(await scheduled(workflow.id)).toBe(false);
  });

  it('answers 400 to an id that is not a UUID and 401 without a session', async () => {
    await http()
      .get('/workflows/not-a-uuid')
      .set('Cookie', owner.cookie)
      .expect(400);
    await http().get('/workflows').expect(401);
  });
});
