import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module.ts';

const worker = await NestFactory.createApplicationContext(WorkerModule);
worker.enableShutdownHooks();
