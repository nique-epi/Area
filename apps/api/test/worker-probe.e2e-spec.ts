import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from '@/worker.module.ts';

const PROBE = fileURLToPath(new URL('../src/worker-probe.ts', import.meta.url));
const CLOSED_REDIS_URL = 'redis://127.0.0.1:1';

const probe = (env: NodeJS.ProcessEnv = process.env) =>
  new Promise<number | null>((resolve) => {
    spawn('bun', [PROBE], { env, stdio: 'ignore' }).on('exit', resolve);
  });

describe('worker probe (e2e)', () => {
  let worker: INestApplicationContext | undefined;

  afterEach(async () => {
    await worker?.close();
    worker = undefined;
  });

  it('fails while no worker listens to the runs queue', async () => {
    expect(await probe()).toBe(1);
  });

  it('succeeds while a worker listens to the runs queue', async () => {
    worker = await NestFactory.createApplicationContext(WorkerModule);
    expect(await probe()).toBe(0);
  });

  it('fails within its deadline when Redis does not answer', async () => {
    expect(await probe({ ...process.env, REDIS_URL: CLOSED_REDIS_URL })).toBe(
      1,
    );
  });
});
