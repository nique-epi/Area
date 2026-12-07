import { Global, Module } from '@nestjs/common';
import { PrismaService } from '@/database/services/prisma.service.ts';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
