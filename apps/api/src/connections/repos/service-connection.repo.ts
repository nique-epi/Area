import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import {
  type ServiceConnection,
  ServiceConnectionStatus,
} from '@/connections/models/service-connection.model.ts';

@Injectable()
export class ServiceConnectionRepo {
  constructor(private readonly prisma: PrismaService) {}

  upsertConnected(
    userId: string,
    serviceId: string,
    accountId: string,
  ): Promise<ServiceConnection> {
    return this.prisma.serviceConnection.upsert({
      where: { userId_serviceId: { userId, serviceId } },
      create: { userId, serviceId, accountId },
      update: { accountId, status: ServiceConnectionStatus.CONNECTED },
    });
  }

  listOwned(userId: string): Promise<ServiceConnection[]> {
    return this.prisma.serviceConnection.findMany({
      where: { userId },
      orderBy: { serviceId: 'asc' },
    });
  }
}
