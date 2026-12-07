import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { RegistryService } from '@/connectors/registry/services/registry.service.ts';

/** Collects the service connectors declared anywhere in the application. */
@Module({
  imports: [DiscoveryModule],
  providers: [RegistryService],
  exports: [RegistryService],
})
export class RegistryModule {}
