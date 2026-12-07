import { Global, Module } from '@nestjs/common';
import { PrismaService } from './services/prisma.service.ts';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
