import { Controller, Get } from '@nestjs/common';
import {
  RegistryService,
  type ServiceConnector,
} from '../../registry/index.js';
import type {
  CatalogResponseDto,
  CatalogServiceDto,
} from '../validators/catalog.dto.js';

const toCatalogService = ({
  id,
  name,
  description,
  actions,
  reactions,
}: ServiceConnector): CatalogServiceDto => ({
  id,
  name,
  description,
  actions,
  reactions,
});

/** Lists the services with what clients need to build their forms. */
@Controller('services')
export class CatalogController {
  constructor(private readonly registry: RegistryService) {}

  @Get()
  list(): CatalogResponseDto {
    return { services: this.registry.list().map(toCatalogService) };
  }
}
