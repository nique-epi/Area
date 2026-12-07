import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthStatusDto } from '../validators/health.dto.js';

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
