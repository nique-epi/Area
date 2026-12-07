import { Controller, Get, Ip } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RegistryService } from '../../connectors/registry/index.ts';
import { toAboutResponse } from '../services/helpers/about.helper.ts';
import type { AboutResponseDto } from '../validators/about.dto.ts';

/** Describes the client, the server time and every service the platform offers. */
@AllowAnonymous()
@Controller()
export class AboutController {
  constructor(private readonly registry: RegistryService) {}

  @Get('about.json')
  describe(@Ip() clientHost: string): AboutResponseDto {
    return toAboutResponse(clientHost, this.registry.definitions(), Date.now());
  }
}
