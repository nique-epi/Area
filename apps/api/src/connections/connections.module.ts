import { Module } from '@nestjs/common';
import { ServiceConnectionRepo } from '@/connections/repos/service-connection.repo.ts';
import { ConnectionsService } from '@/connections/services/connections.service.ts';

@Module({
  providers: [ServiceConnectionRepo, ConnectionsService],
  exports: [ConnectionsService],
})
export class ConnectionsModule {}
