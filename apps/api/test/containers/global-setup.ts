import { execFileSync } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer } from '@testcontainers/redis';
import {
  GenericContainer,
  Wait,
  type StartedTestContainer,
} from 'testcontainers';
import type { TestProject } from 'vitest/node';

const POSTGRES_IMAGE = 'postgres:17';
const REDIS_IMAGE = 'redis:8';
const MAILPIT_IMAGE = 'axllent/mailpit:v1.34.0';
const MAILPIT_SMTP_PORT = 1025;
const MAILPIT_HTTP_PORT = 8025;
const MAILPIT_READY_PATH = '/readyz';
const MAILPIT_ENV = { MP_SMTP_DISABLE_RDNS: 'true' };

export type ContainerEnv = {
  DATABASE_URL: string;
  REDIS_URL: string;
  SMTP_HOST: string;
  SMTP_PORT: string;
  SMTP_USER: string;
  SMTP_PASSWORD: string;
};

declare module 'vitest' {
  export interface ProvidedContext {
    containerEnv: ContainerEnv;
    mailpitUrl: string;
  }
}

export class MigrationError extends Error {
  override name = 'MigrationError';
}

function applyMigrations(apiRoot: string, databaseUrl: string): void {
  try {
    execFileSync('bun', ['run', 'db:deploy'], {
      cwd: apiRoot,
      stdio: 'pipe',
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: Buffer; stderr?: Buffer };
    throw new MigrationError(
      `prisma migrate deploy failed on the test database\n${String(stdout ?? '')}${String(stderr ?? '')}`,
      { cause: error },
    );
  }
}

function startMailpit(): Promise<StartedTestContainer> {
  return new GenericContainer(MAILPIT_IMAGE)
    .withEnvironment(MAILPIT_ENV)
    .withExposedPorts(MAILPIT_SMTP_PORT, MAILPIT_HTTP_PORT)
    .withWaitStrategy(Wait.forHttp(MAILPIT_READY_PATH, MAILPIT_HTTP_PORT))
    .start();
}

export default async function setup(project: TestProject) {
  const [postgres, redis, mailpit] = await Promise.all([
    new PostgreSqlContainer(POSTGRES_IMAGE).start(),
    new RedisContainer(REDIS_IMAGE).start(),
    startMailpit(),
  ]);
  const stopContainers = async () => {
    await Promise.all([postgres.stop(), redis.stop(), mailpit.stop()]);
  };
  const databaseUrl = postgres.getConnectionUri();
  let smtpHost: string;
  try {
    applyMigrations(project.config.root, databaseUrl);
    smtpHost = (await lookup(mailpit.getHost())).address;
  } catch (error) {
    await stopContainers();
    throw error;
  }

  project.provide('containerEnv', {
    DATABASE_URL: databaseUrl,
    REDIS_URL: redis.getConnectionUrl(),
    SMTP_HOST: smtpHost,
    SMTP_PORT: String(mailpit.getMappedPort(MAILPIT_SMTP_PORT)),
    SMTP_USER: '',
    SMTP_PASSWORD: '',
  });
  project.provide(
    'mailpitUrl',
    `http://${mailpit.getHost()}:${mailpit.getMappedPort(MAILPIT_HTTP_PORT)}`,
  );

  return stopContainers;
}
