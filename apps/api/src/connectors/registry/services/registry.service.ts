import { Injectable, type OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { CONNECTOR_KEY } from '../decorators/connector.decorator.js';
import type { ServiceConnector } from '../models/connector.model.js';
import { catalogueProblems } from './helpers/connector.helper.js';

/** Error thrown at boot when the discovered connectors are inconsistent. */
export class ConnectorDefinitionError extends Error {
  override readonly name = 'ConnectorDefinitionError';
}

/** Holds every service connector of the application, discovered at boot. */
@Injectable()
export class RegistryService implements OnModuleInit {
  private connectors: ServiceConnector[] = [];

  constructor(private readonly discovery: DiscoveryService) {}

  onModuleInit(): void {
    const connectors = this.discovery
      .getProviders({ metadataKey: CONNECTOR_KEY })
      .map((wrapper) => wrapper.instance as ServiceConnector);
    const problems = catalogueProblems(connectors);
    if (problems.length > 0) {
      throw new ConnectorDefinitionError(problems.join('; '));
    }
    this.connectors = connectors.toSorted((a, b) => (a.id < b.id ? -1 : 1));
  }

  list(): ServiceConnector[] {
    return this.connectors;
  }
}
