import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { HealthStatusDto } from '@/health/validators/health.dto.ts';

@AllowAnonymous()
@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get('live')
  @ApiOperation({ summary: 'Report that the server process is running' })
  @ApiOkResponse({
    type: HealthStatusDto,
    description: 'The server process is running',
  })
  live(): HealthStatusDto {
    return { status: 'ok' };
  }
}
