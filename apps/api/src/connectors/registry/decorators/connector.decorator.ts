import { applyDecorators, Injectable, type Type } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import type { ServiceConnector } from '@/connectors/registry/models/connector.model.ts';

const ConnectorMarker = DiscoveryService.createDecorator();

/** Metadata key the registry looks up to find the connectors. */
export const CONNECTOR_KEY = ConnectorMarker.KEY;

/** Makes a class an injectable service connector that the registry finds at boot. */
export function Connector(): (target: Type<ServiceConnector>) => void {
  return applyDecorators(Injectable(), ConnectorMarker());
}
