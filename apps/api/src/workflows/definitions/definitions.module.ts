import { Module } from '@nestjs/common';
import { RegistryModule } from '@/connectors/registry/index.ts';
import { DefinitionsService } from '@/workflows/definitions/services/definitions.service.ts';

/** Validates workflow definitions for the modules that save or run them. */
@Module({
  imports: [RegistryModule],
  providers: [DefinitionsService],
  exports: [DefinitionsService],
})
export class DefinitionsModule {}
