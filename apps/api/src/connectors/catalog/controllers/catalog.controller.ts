import { Controller, Get } from '@nestjs/common';
import { RegistryService } from '../../registry/index.js';
import type { CatalogResponseDto } from '../validators/catalog.dto.js';

/** Lists the services with what clients need to build their forms. */
@Controller('services')
export class CatalogController {
  constructor(private readonly registry: RegistryService) {}

  @Get()
  list(): CatalogResponseDto {
    return { services: this.registry.definitions() };
  }
}
