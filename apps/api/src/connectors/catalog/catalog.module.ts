import { Module } from '@nestjs/common';
import { RegistryModule } from '../registry/index.js';
import { CatalogController } from './controllers/catalog.controller.js';

/** Serves the full catalogue of actions and reactions to the clients. */
@Module({
  imports: [RegistryModule],
  controllers: [CatalogController],
})
export class CatalogModule {}
