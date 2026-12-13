import { Injectable } from '@nestjs/common';
import type { ServiceConnection } from '@/connections/models/service-connection.model.ts';
import { ServiceConnectionRepo } from '@/connections/repos/service-connection.repo.ts';

/** Records the services a user plugged into AREA. */
@Injectable()
export class ConnectionsService {
  constructor(private readonly connections: ServiceConnectionRepo) {}

  /** Marks the service connected through the given Better Auth account. */
  connect(
    userId: string,
    serviceId: string,
    accountId: string,
  ): Promise<ServiceConnection> {
    return this.connections.upsertConnected(userId, serviceId, accountId);
  }

  /** The services the user plugged in, by service id. */
  list(userId: string): Promise<ServiceConnection[]> {
    return this.connections.listOwned(userId);
  }
}
