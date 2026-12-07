import { DiscoveryService } from '@nestjs/core';

/** Marks a provider as a service connector, so the registry finds it at boot. */
export const Connector = DiscoveryService.createDecorator();
