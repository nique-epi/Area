import { Controller, Get, Ip } from '@nestjs/common';
import { RegistryService } from '../../connectors/registry/index.js';
import { toAboutResponse } from '../services/helpers/about.helper.js';
import type { AboutResponseDto } from '../validators/about.dto.js';

/** Describes the client, the server time and every service the platform offers. */
@Controller()
export class AboutController {
  constructor(private readonly registry: RegistryService) {}

  @Get('about.json')
  describe(@Ip() clientHost: string): AboutResponseDto {
    return toAboutResponse(clientHost, this.registry.definitions(), Date.now());
  }
}
