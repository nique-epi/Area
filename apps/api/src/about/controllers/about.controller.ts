import { Controller, Get, Ip } from '@nestjs/common';
import {
  RegistryService,
  type NodeDefinition,
  type ServiceConnector,
} from '../../connectors/registry/index.js';
import type {
  AboutNodeDto,
  AboutResponseDto,
  AboutServiceDto,
} from '../validators/about.dto.js';

const toAboutNode = ({ id, description }: NodeDefinition): AboutNodeDto => ({
  name: id,
  description,
});

const toAboutService = (connector: ServiceConnector): AboutServiceDto => ({
  name: connector.id,
  actions: connector.actions.map(toAboutNode),
  reactions: connector.reactions.map(toAboutNode),
});

/** Describes the client, the server time and every service the platform offers. */
@Controller()
export class AboutController {
  constructor(private readonly registry: RegistryService) {}

  @Get('about.json')
  describe(@Ip() clientHost: string): AboutResponseDto {
    return {
      client: { host: clientHost },
      server: {
        current_time: Math.floor(Date.now() / 1000),
        services: this.registry.list().map(toAboutService),
      },
    };
  }
}
