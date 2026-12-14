import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { POLLS_QUEUE } from '@/workflows/polling/jobs/index.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/index.ts';
import { createAuthTestApp } from '@test/test-helpers/auth-app.test-helper.ts';

const SCRIPT_SOURCE = /<script defer src="([^"]+)"/;

describe('Jobs monitor (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createAuthTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /tasks serves the Bull Board dashboard with its assets under /tasks', async () => {
    const response = await request(app.getHttpServer())
      .get('/tasks')
      .expect(200);
    expect(response.type).toBe('text/html');
    expect(response.text).toContain('<base href="/tasks/" />');
    const script = SCRIPT_SOURCE.exec(response.text)?.[1];
    expect(script).toBeDefined();
    await request(app.getHttpServer()).get(`/tasks/${script}`).expect(200);
  });

  it('GET /tasks/api/queues lists the workflow runs and polls queues', async () => {
    const response = await request(app.getHttpServer())
      .get('/tasks/api/queues')
      .expect(200);
    const queues = (response.body as { queues: { name: string }[] }).queues;
    expect(queues.map((queue) => queue.name).sort()).toEqual(
      [POLLS_QUEUE, RUNS_QUEUE].sort(),
    );
  });
});
