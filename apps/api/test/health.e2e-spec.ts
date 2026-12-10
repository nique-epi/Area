import { once } from 'node:events';
import {
  createServer,
  type AddressInfo,
  type Server,
  type Socket,
} from 'node:net';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { HealthCheckResult } from '@nestjs/terminus';
import request from 'supertest';
import {
  NO_ANSWER_MESSAGE,
  NO_WORKER_MESSAGE,
} from '@/health/constants/health.constants.ts';
import { WorkerModule } from '@/worker.module.ts';
import { createAuthTestApp } from '@test/test-helpers/auth-app.test-helper.ts';

const READY_ROUTE = '/health/ready';
const READY_DEADLINE_MS = 1000;
const LEAK_SENTINEL = 'leak-sentinel-password';
const LOOPBACK = '127.0.0.1';
const REPEATED_PROBES = 3;
const RELEASE_DEADLINE_MS = 1000;

async function listen(server: Server): Promise<number> {
  server.listen(0, LOOPBACK);
  await once(server, 'listening');
  return (server.address() as AddressInfo).port;
}

function close(server: Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()));
}

async function readReadiness(
  app: NestExpressApplication,
  status: number,
): Promise<HealthCheckResult> {
  const response = await request(app.getHttpServer())
    .get(READY_ROUTE)
    .expect(status);
  return response.body as HealthCheckResult;
}

async function closedPort(): Promise<number> {
  const server = createServer();
  const port = await listen(server);
  await close(server);
  return port;
}

describe('GET /health/ready (e2e)', () => {
  let app: NestExpressApplication | undefined;
  let worker: INestApplicationContext | undefined;

  afterEach(async () => {
    await app?.close();
    await worker?.close();
    app = undefined;
    worker = undefined;
    vi.unstubAllEnvs();
  });

  it('answers 200 with every dependency up while a worker listens to the queue', async () => {
    worker = await NestFactory.createApplicationContext(WorkerModule);
    app = await createAuthTestApp();

    expect(await readReadiness(app, 200)).toMatchObject({
      status: 'ok',
      details: {
        database: { status: 'up' },
        redis: { status: 'up' },
        worker: { status: 'up' },
      },
    });
  });

  it('reports the worker as degraded without failing when no worker listens', async () => {
    app = await createAuthTestApp();

    expect(await readReadiness(app, 200)).toMatchObject({
      status: 'degraded',
      details: {
        database: { status: 'up' },
        redis: { status: 'up' },
        worker: { status: 'degraded', message: NO_WORKER_MESSAGE },
      },
    });
  });

  it('fails and names the database when it refuses connections, without leaking how to reach it', async () => {
    const port = await closedPort();
    vi.stubEnv(
      'DATABASE_URL',
      `postgresql://area:${LEAK_SENTINEL}@${LOOPBACK}:${port}/area`,
    );
    app = await createAuthTestApp();

    const readiness = await readReadiness(app, 503);

    expect(readiness).toMatchObject({
      status: 'error',
      error: { database: { status: 'down', message: NO_ANSWER_MESSAGE } },
      info: { redis: { status: 'up' } },
    });
    const body = JSON.stringify(readiness);
    expect(body).not.toContain(LEAK_SENTINEL);
    expect(body).not.toContain(String(port));
    expect(body).not.toContain('postgresql://');
    expect(body).not.toContain('stack');
  });

  it('answers within a second when the database and Redis accept connections but never reply', async () => {
    const sockets = new Set<Socket>();
    const silent = createServer((socket) => sockets.add(socket));
    const port = await listen(silent);
    vi.stubEnv(
      'DATABASE_URL',
      `postgresql://area:area@${LOOPBACK}:${port}/area`,
    );
    vi.stubEnv('REDIS_URL', `redis://${LOOPBACK}:${port}`);
    app = await createAuthTestApp();

    try {
      const started = performance.now();
      const readiness = await readReadiness(app, 503);
      const elapsed = performance.now() - started;

      expect(elapsed).toBeLessThan(READY_DEADLINE_MS);
      expect(readiness).toMatchObject({
        error: { database: { status: 'down' }, redis: { status: 'down' } },
      });
    } finally {
      for (const socket of sockets) {
        socket.destroy();
      }
      await close(silent);
    }
  });

  it('closes the connections its probes opened to a database that never replies', async () => {
    const open = new Set<Socket>();
    const silent = createServer((socket) => {
      open.add(socket);
      socket.on('close', () => open.delete(socket));
      socket.resume();
    });
    const port = await listen(silent);
    vi.stubEnv(
      'DATABASE_URL',
      `postgresql://area:area@${LOOPBACK}:${port}/area`,
    );
    app = await createAuthTestApp();

    try {
      for (let probe = 0; probe < REPEATED_PROBES; probe += 1) {
        await readReadiness(app, 503);
      }

      await vi.waitFor(() => expect(open.size).toBe(0), {
        timeout: RELEASE_DEADLINE_MS,
      });
    } finally {
      for (const socket of open) {
        socket.destroy();
      }
      await close(silent);
    }
  });
});
