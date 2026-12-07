import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

/** Connects every BullMQ queue and worker of the process to Redis. */
@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: () => ({ connection: { url: process.env.REDIS_URL } }),
    }),
  ],
})
export class QueueModule {}
