import { Module } from '@nestjs/common';
import { RegistryModule } from '@/connectors/registry/index.ts';
import { AboutController } from '@/about/controllers/about.controller.ts';

/** Serves /about.json, the description of the platform. */
@Module({
  imports: [RegistryModule],
  controllers: [AboutController],
})
export class AboutModule {}
