import { Module } from '@nestjs/common';
import { Connector } from '@/connectors/registry/decorators/connector.decorator.ts';
import type {
  ServiceConnector,
  ServiceDefinition,
} from '@/connectors/registry/models/connector.model.ts';

/** Test connector whose service id is one of OAUTH_SERVICES, so it connects through OAuth. */
@Connector()
export class OAuthServiceConnector implements ServiceConnector {
  readonly definition: ServiceDefinition = {
    id: 'github',
    name: 'GitHub',
    description: 'Test service plugged in through OAuth.',
    actions: [],
    reactions: [],
  };
}

/** Registers a test connector of a service that needs an OAuth connection. */
@Module({ providers: [OAuthServiceConnector] })
export class FakeOAuthConnectorsModule {}
