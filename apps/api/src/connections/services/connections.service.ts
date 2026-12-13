import { Injectable } from '@nestjs/common';
import { decryptOAuthToken } from '@/auth/services/helpers/auth-secret.helper.ts';
import type {
  ConnectedService,
  ServiceConnection,
} from '@/connections/models/service-connection.model.ts';
import { ServiceConnectionRepo } from '@/connections/repos/service-connection.repo.ts';

/** Error thrown when a user has no working connection to the service a workflow uses. */
export class ServiceNotConnectedError extends Error {
  override readonly name = 'ServiceNotConnectedError';

  constructor(readonly serviceId: string) {
    super(`the service "${serviceId}" is not connected`);
  }
}

/** Records the services a user plugged into AREA, and gives out what AREA holds on them. */
@Injectable()
export class ConnectionsService {
  constructor(private readonly connections: ServiceConnectionRepo) {}

  /** Marks the service connected through the given Better Auth account, keeping what was handed over before. */
  async connect(
    userId: string,
    serviceId: string,
    accountId: string,
    resourceIds: string[],
  ): Promise<ServiceConnection> {
    const known = await this.connections.resourceIdsOf(userId, serviceId);
    return this.connections.upsertConnected(userId, serviceId, accountId, [
      ...new Set([...known, ...resourceIds]),
    ]);
  }

  /** The OAuth access token AREA holds for the user on the service, decrypted. */
  async accessToken(userId: string, serviceId: string): Promise<string> {
    const { account } = await this.connected(userId, serviceId);
    if (!account?.accessToken) {
      throw new ServiceNotConnectedError(serviceId);
    }
    return decryptOAuthToken(account.accessToken);
  }

  /** What the user handed to AREA on the service when plugging it in. */
  async resourceIds(userId: string, serviceId: string): Promise<string[]> {
    return (await this.connected(userId, serviceId)).resourceIds;
  }

  private async connected(
    userId: string,
    serviceId: string,
  ): Promise<ConnectedService> {
    const connection = await this.connections.findConnected(userId, serviceId);
    if (!connection) {
      throw new ServiceNotConnectedError(serviceId);
    }
    return connection;
  }

  /** The services the user plugged in, by service id. */
  list(userId: string): Promise<ServiceConnection[]> {
    return this.connections.listOwned(userId);
  }
}
