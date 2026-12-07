import { ApiProperty } from '@nestjs/swagger';

/** An action or a reaction as /about.json lists it. */
export class AboutNodeDto {
  @ApiProperty({ example: 'message_received' })
  name: string;

  @ApiProperty({ example: 'A message reached a channel.' })
  description: string;
}

/** A service with its actions and reactions. */
export class AboutServiceDto {
  @ApiProperty({ example: 'discord' })
  name: string;

  @ApiProperty({ type: [AboutNodeDto] })
  actions: AboutNodeDto[];

  @ApiProperty({ type: [AboutNodeDto] })
  reactions: AboutNodeDto[];
}

/** The client that made the request. */
export class AboutClientDto {
  @ApiProperty({
    description: 'Address the server sees for the client',
    example: '10.101.53.35',
  })
  host: string;
}

/** The server time, in Unix seconds, and the services it offers. */
export class AboutServerDto {
  @ApiProperty({
    type: 'integer',
    description: 'Server time in Unix seconds',
    example: 1531680780,
  })
  current_time: number;

  @ApiProperty({ type: [AboutServiceDto] })
  services: AboutServiceDto[];
}

/** Body of GET /about.json. */
export class AboutResponseDto {
  @ApiProperty({ type: AboutClientDto })
  client: AboutClientDto;

  @ApiProperty({ type: AboutServerDto })
  server: AboutServerDto;
}
