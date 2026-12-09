import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheck, type HealthCheckResult } from '@nestjs/terminus';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { HealthService } from '@/health/services/health.service.ts';
import { HealthStatusDto } from '@/health/validators/health.dto.ts';

@AllowAnonymous()
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get('live')
  @ApiOperation({ summary: 'Report that the server process is running' })
  @ApiOkResponse({
    type: HealthStatusDto,
    description: 'The server process is running',
  })
  live(): HealthStatusDto {
    return { status: 'ok' };
  }

  @Get('ready')
  @HealthCheck()
  @ApiOperation({
    summary:
      'Report the state of the database, Redis and the worker, each checked in under a second',
  })
  ready(): Promise<HealthCheckResult> {
    return this.health.ready();
  }
}
