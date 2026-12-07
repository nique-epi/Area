import { Module } from '@nestjs/common';
import { RegistryModule } from '../registry/index.ts';
import { CatalogController } from './controllers/catalog.controller.ts';

/** Serves the full catalogue of actions and reactions to the clients. */
@Module({
  imports: [RegistryModule],
  controllers: [CatalogController],
})
export class CatalogModule {}
