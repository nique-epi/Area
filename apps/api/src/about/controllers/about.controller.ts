import { Controller, Get, Ip } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RegistryService } from '@/connectors/registry/index.ts';
import { toAboutResponse } from '@/about/services/helpers/about.helper.ts';
import { AboutResponseDto } from '@/about/validators/about.dto.ts';

/** Describes the client, the server time and every service the platform offers. */
@AllowAnonymous()
@ApiTags('about')
@Controller()
export class AboutController {
  constructor(private readonly registry: RegistryService) {}

  @Get('about.json')
  @ApiOperation({
    summary: 'Describe the client, the server time and every service',
  })
  @ApiOkResponse({
    type: AboutResponseDto,
    description: 'The client, the server time and the services',
  })
  describe(@Ip() clientHost: string): AboutResponseDto {
    return toAboutResponse(clientHost, this.registry.definitions(), Date.now());
  }
}
