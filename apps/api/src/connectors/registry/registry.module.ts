import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { RegistryService } from './services/registry.service.js';

/** Collects the service connectors declared anywhere in the application. */
@Module({
  imports: [DiscoveryModule],
  providers: [RegistryService],
  exports: [RegistryService],
})
export class RegistryModule {}
