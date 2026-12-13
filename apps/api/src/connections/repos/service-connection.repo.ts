import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import {
  type ConnectedService,
  type ServiceConnection,
  ServiceConnectionStatus,
} from '@/connections/models/service-connection.model.ts';

@Injectable()
export class ServiceConnectionRepo {
  constructor(private readonly prisma: PrismaService) {}

  async resourceIdsOf(userId: string, serviceId: string): Promise<string[]> {
    const connection = await this.prisma.serviceConnection.findUnique({
      where: { userId_serviceId: { userId, serviceId } },
      select: { resourceIds: true },
    });
    return connection?.resourceIds ?? [];
  }

  upsertConnected(
    userId: string,
    serviceId: string,
    accountId: string,
    resourceIds: string[],
  ): Promise<ServiceConnection> {
    return this.prisma.serviceConnection.upsert({
      where: { userId_serviceId: { userId, serviceId } },
      create: { userId, serviceId, accountId, resourceIds },
      update: {
        accountId,
        resourceIds,
        status: ServiceConnectionStatus.CONNECTED,
      },
    });
  }

  findConnected(
    userId: string,
    serviceId: string,
  ): Promise<ConnectedService | null> {
    return this.prisma.serviceConnection.findFirst({
      where: { userId, serviceId, status: ServiceConnectionStatus.CONNECTED },
      select: { resourceIds: true, account: { select: { accessToken: true } } },
    });
  }

  listOwned(userId: string): Promise<ServiceConnection[]> {
    return this.prisma.serviceConnection.findMany({
      where: { userId },
      orderBy: { serviceId: 'asc' },
    });
  }
}
