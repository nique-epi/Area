import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RegistryService } from '@/connectors/registry/index.ts';
import { CatalogResponseDto } from '@/connectors/catalog/validators/catalog.dto.ts';

/** Lists the services with what clients need to build their forms. */
@AllowAnonymous()
@ApiTags('services')
@Controller('services')
export class CatalogController {
  constructor(private readonly registry: RegistryService) {}

  @Get()
  @ApiOperation({
    summary: 'List every service with its actions and reactions',
  })
  @ApiOkResponse({
    type: CatalogResponseDto,
    description: 'The services, their parameters and published keys',
  })
  list(): CatalogResponseDto {
    return { services: this.registry.definitions() };
  }
}
