import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import {
  HealthCheckService,
  HealthIndicatorService,
  PrismaHealthIndicator,
  type HealthCheckResult,
} from '@nestjs/terminus';
import type { Queue } from 'bullmq';
import { PrismaProbeService } from '@/database/index.ts';
import {
  CHECK_TIMEOUT,
  DATABASE_CHECK,
  NO_ANSWER_MESSAGE,
  NO_WORKER_MESSAGE,
  REDIS_CHECK,
  WORKER_CHECK,
} from '@/health/constants/health.constants.ts';
import { RUNS_QUEUE } from '@/workflows/runs/jobs/index.ts';

@Injectable()
export class HealthService {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly prismaIndicator: PrismaHealthIndicator,
    private readonly probe: PrismaProbeService,
    @InjectQueue(RUNS_QUEUE) private readonly runs: Queue,
  ) {}

  ready(): Promise<HealthCheckResult> {
    return this.health.check([
      () =>
        this.prismaIndicator
          .pingCheck(DATABASE_CHECK, this.probe)
          .withTimeout(CHECK_TIMEOUT)
          .withFailureData({ message: NO_ANSWER_MESSAGE }),
      () =>
        this.indicators
          .check(REDIS_CHECK)
          .attempt(async () => {
            await this.runs.isPaused();
          })
          .withTimeout(CHECK_TIMEOUT)
          .withFailureData({ message: NO_ANSWER_MESSAGE }),
      () =>
        this.indicators
          .check(WORKER_CHECK)
          .attempt(async () => {
            if ((await this.runs.getWorkersCount()) === 0) {
              throw new Error(NO_WORKER_MESSAGE);
            }
          })
          .withTimeout(CHECK_TIMEOUT)
          .withFailureData({ message: NO_WORKER_MESSAGE })
          .degradedOnFailure(),
    ]);
  }
}
