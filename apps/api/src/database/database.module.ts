import { Global, Module } from '@nestjs/common';
import { PrismaProbeService } from '@/database/services/prisma-probe.service.ts';
import { PrismaService } from '@/database/services/prisma.service.ts';

@Global()
@Module({
  providers: [PrismaService, PrismaProbeService],
  exports: [PrismaService, PrismaProbeService],
})
export class DatabaseModule {}
