import type { Type } from '@nestjs/common';
import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger';
import {
  OAUTH_PROVIDER_IDS,
  type OAuthProviderId,
} from '@/connections/index.ts';
import type {
  NodeDefinition,
  ParameterProperty,
  ParameterSchema,
  PublishedKey,
  ServiceDefinition,
} from '@/connectors/registry/index.ts';

/** A text parameter, optionally limited to a list of values. */
export class StringParameterDto {
  @ApiProperty({ enum: ['string'] })
  type: 'string';

  @ApiProperty({ example: 'Channel to watch.' })
  description: string;

  @ApiProperty({ type: [String], required: false })
  enum?: string[];
}

/** A numeric parameter, optionally bounded. */
export class NumberParameterDto {
  @ApiProperty({ enum: ['integer', 'number'] })
  type: 'integer' | 'number';

  @ApiProperty({ example: 'Minutes between two checks.' })
  description: string;

  @ApiProperty({ required: false })
  minimum?: number;

  @ApiProperty({ required: false })
  maximum?: number;
}

/** A yes-or-no parameter. */
export class BooleanParameterDto {
  @ApiProperty({ enum: ['boolean'] })
  type: 'boolean';

  @ApiProperty({ example: 'Include archived items.' })
  description: string;
}

const PARAMETER_DTOS = {
  string: StringParameterDto,
  integer: NumberParameterDto,
  number: NumberParameterDto,
  boolean: BooleanParameterDto,
} satisfies Record<ParameterProperty['type'], Type<ParameterProperty>>;

const PARAMETER_DTO_CLASSES = [...new Set(Object.values(PARAMETER_DTOS))];

/** JSON Schema (a draft 2020-12 subset) of the parameters of an action or a reaction. */
@ApiExtraModels(...PARAMETER_DTO_CLASSES)
export class ParameterSchemaDto implements ParameterSchema {
  @ApiProperty({ enum: ['object'] })
  type: 'object';

  @ApiProperty({
    type: 'object',
    description: 'Each parameter by name',
    additionalProperties: {
      oneOf: PARAMETER_DTO_CLASSES.map((dto) => ({
        $ref: getSchemaPath(dto),
      })),
    },
  })
  properties: Record<string, ParameterProperty>;

  @ApiProperty({
    type: [String],
    description: 'Names of the parameters a user must fill in',
  })
  required: string[];

  @ApiProperty({ enum: [false] })
  additionalProperties: false;
}

/** A value an action or a reaction publishes for the later nodes of a workflow. */
export class PublishedKeyDto implements PublishedKey {
  @ApiProperty({ example: 'text' })
  key: string;

  @ApiProperty({ enum: ['string', 'number', 'boolean'] })
  type: 'string' | 'number' | 'boolean';

  @ApiProperty({ example: 'Text of the message.' })
  description: string;
}

/** An action or a reaction with its parameters and the keys it publishes. */
export class CatalogNodeDto implements NodeDefinition {
  @ApiProperty({ example: 'message_received' })
  id: string;

  @ApiProperty({ example: 'Message received' })
  name: string;

  @ApiProperty({ example: 'A message reached a channel.' })
  description: string;

  @ApiProperty({ type: ParameterSchemaDto })
  parameters: ParameterSchemaDto;

  @ApiProperty({ type: [PublishedKeyDto] })
  publishes: PublishedKeyDto[];
}

/** One service with the full definition of its actions and reactions. */
export class CatalogServiceDto implements ServiceDefinition {
  @ApiProperty({ example: 'discord' })
  id: string;

  @ApiProperty({ example: 'Discord' })
  name: string;

  @ApiProperty({ example: 'Chat platform for communities.' })
  description: string;

  @ApiProperty({
    enum: OAUTH_PROVIDER_IDS,
    enumName: 'OAuthProviderId',
    nullable: true,
    description:
      'Provider to pass to POST /api/auth/link-social, or null when the service needs no connection',
  })
  oauthProvider: OAuthProviderId | null;

  @ApiProperty({ type: [CatalogNodeDto] })
  actions: CatalogNodeDto[];

  @ApiProperty({ type: [CatalogNodeDto] })
  reactions: CatalogNodeDto[];
}

/** Body of GET /services. */
export class CatalogResponseDto {
  @ApiProperty({ type: [CatalogServiceDto] })
  services: CatalogServiceDto[];
}
