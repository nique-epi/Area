import { Controller, Get } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RegistryService } from '../../registry/index.ts';
import type { CatalogResponseDto } from '../validators/catalog.dto.ts';

/** Lists the services with what clients need to build their forms. */
@AllowAnonymous()
@Controller('services')
export class CatalogController {
  constructor(private readonly registry: RegistryService) {}

  @Get()
  list(): CatalogResponseDto {
    return { services: this.registry.definitions() };
  }
}
