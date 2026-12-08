import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@generated/prisma/client.ts';
import {
  PROBE_DEADLINE_MS,
  PROBE_POOL_SIZE,
} from '@/database/constants/database.constants.ts';

@Injectable()
export class PrismaProbeService
  extends PrismaClient
  implements OnModuleDestroy
{
  constructor() {
    super({
      adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL,
        max: PROBE_POOL_SIZE,
        connectionTimeoutMillis: PROBE_DEADLINE_MS,
        query_timeout: PROBE_DEADLINE_MS,
      }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
