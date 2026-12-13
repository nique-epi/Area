import { Injectable, type OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { CONNECTOR_KEY } from '@/connectors/registry/decorators/connector.decorator.ts';
import type {
  DetectedEvent,
  PublishedValues,
  ReactionCall,
  ServiceConnector,
  ServiceDefinition,
} from '@/connectors/registry/models/connector.model.ts';
import { catalogueProblems } from '@/connectors/registry/services/helpers/connector.helper.ts';

/** Error thrown at boot when the discovered connectors are inconsistent. */
export class ConnectorDefinitionError extends Error {
  override readonly name = 'ConnectorDefinitionError';
}

/** Error thrown when no connector serves the requested service. */
export class UnknownServiceError extends Error {
  override readonly name = 'UnknownServiceError';

  constructor(readonly serviceId: string) {
    super(`no connector serves the service "${serviceId}"`);
  }
}

/** Error thrown when a connector is asked what an action saw and cannot tell. */
export class ActionNotSupportedError extends Error {
  override readonly name = 'ActionNotSupportedError';

  constructor(
    readonly serviceId: string,
    readonly action: string,
  ) {
    super(`the connector of "${serviceId}" does not detect "${action}"`);
  }
}

/** Error thrown when a connector is asked for a reaction it cannot carry out. */
export class ReactionNotSupportedError extends Error {
  override readonly name = 'ReactionNotSupportedError';

  constructor(
    readonly serviceId: string,
    readonly reaction: string,
  ) {
    super(`the connector of "${serviceId}" does not carry out "${reaction}"`);
  }
}

/** Finds every service connector at boot and gives them out by service id. */
@Injectable()
export class RegistryService implements OnModuleInit {
  private connectors = new Map<string, ServiceConnector>();

  constructor(private readonly discovery: DiscoveryService) {}

  onModuleInit(): void {
    const connectors = this.discovery
      .getProviders({ metadataKey: CONNECTOR_KEY })
      .map((wrapper) => wrapper.instance as ServiceConnector);
    const problems = catalogueProblems(
      connectors.map(({ definition }) => definition),
    );
    if (problems.length > 0) {
      throw new ConnectorDefinitionError(problems.join('; '));
    }
    this.connectors = new Map(
      connectors
        .map((connector) => [connector.definition.id, connector] as const)
        .toSorted(([a], [b]) => (a < b ? -1 : 1)),
    );
  }

  get(serviceId: string): ServiceConnector {
    const connector = this.connectors.get(serviceId);
    if (!connector) {
      throw new UnknownServiceError(serviceId);
    }
    return connector;
  }

  detect(
    serviceId: string,
    action: string,
    parameters: PublishedValues,
  ): Promise<DetectedEvent[]> {
    const connector = this.get(serviceId);
    if (!connector.detect) {
      throw new ActionNotSupportedError(serviceId, action);
    }
    return connector.detect(action, parameters);
  }

  react(serviceId: string, call: ReactionCall): Promise<PublishedValues> {
    const connector = this.get(serviceId);
    if (!connector.react) {
      throw new ReactionNotSupportedError(serviceId, call.reaction);
    }
    return connector.react(call);
  }

  definitions(): ServiceDefinition[] {
    return [...this.connectors.values()].map(({ definition }) => definition);
  }
}
