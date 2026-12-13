import { ApiProperty } from '@nestjs/swagger';
import { ServiceConnectionStatus } from '@/connections/models/service-connection.model.ts';

/** A service the signed-in user plugged in. */
export class ServiceConnectionDto {
  @ApiProperty({
    example: 'github',
    description: 'The id GET /services gives the service',
  })
  serviceId!: string;

  @ApiProperty({
    enum: ServiceConnectionStatus,
    enumName: 'ServiceConnectionStatus',
    description:
      'NEEDS_RECONNECT when the provider no longer accepts the tokens',
  })
  status!: ServiceConnectionStatus;
}
