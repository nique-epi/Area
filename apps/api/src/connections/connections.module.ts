import { Module } from '@nestjs/common';
import { ConnectionsController } from '@/connections/controllers/connections.controller.ts';
import { ServiceConnectionRepo } from '@/connections/repos/service-connection.repo.ts';
import { ConnectionsService } from '@/connections/services/connections.service.ts';

@Module({
  controllers: [ConnectionsController],
  providers: [ServiceConnectionRepo, ConnectionsService],
  exports: [ConnectionsService],
})
export class ConnectionsModule {}
