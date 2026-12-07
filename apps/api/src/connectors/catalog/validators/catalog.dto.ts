import type {
  NodeDefinition,
  ServiceDefinition,
} from '../../registry/index.js';

/** One service with the full definition of its actions and reactions. */
export class CatalogServiceDto implements ServiceDefinition {
  id: string;
  name: string;
  description: string;
  actions: NodeDefinition[];
  reactions: NodeDefinition[];
}

/** Body of GET /services. */
export class CatalogResponseDto {
  services: CatalogServiceDto[];
}
