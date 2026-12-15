import { Controller, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { SESSION_COOKIE_SECURITY } from '@/auth/constants/auth.constants.ts';
import type { Auth } from '@/auth/index.ts';
import { CONNECTIONS_PATH } from '@/connections/constants/connections.constants.ts';
import { ConnectionsService } from '@/connections/services/connections.service.ts';
import { ServiceConnectionDto } from '@/connections/validators/connections.dto.ts';

/** The services the signed-in user plugged into AREA. */
@ApiTags('connections')
@ApiCookieAuth(SESSION_COOKIE_SECURITY)
@ApiUnauthorizedResponse({ description: 'No valid session' })
@Controller(CONNECTIONS_PATH)
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Get()
  @ApiOperation({ summary: 'List the services the signed-in user plugged in' })
  @ApiOkResponse({ type: [ServiceConnectionDto] })
  async list(
    @Session() session: UserSession<Auth>,
  ): Promise<ServiceConnectionDto[]> {
    const connections = await this.connections.list(session.user.id);
    return connections.map(({ serviceId, status }) => ({ serviceId, status }));
  }
}
