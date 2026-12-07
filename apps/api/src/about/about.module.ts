import { Module } from '@nestjs/common';
import { RegistryModule } from '../connectors/registry/index.js';
import { AboutController } from './controllers/about.controller.js';

/** Serves /about.json, the description of the platform. */
@Module({
  imports: [RegistryModule],
  controllers: [AboutController],
})
export class AboutModule {}
