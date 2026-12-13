import { randomUUID } from 'node:crypto';
import { encryptOAuthToken } from '@/auth/services/helpers/auth-secret.helper.ts';
import type { PrismaService } from '@/database/index.ts';
import { ServiceConnectionStatus } from '@/connections/models/service-connection.model.ts';
import { UserFixture } from '@/workflows/runs/specs/workflow-run.fixture.ts';

type ConnectionFields = {
  userId?: string;
  serviceId: string;
  accessToken?: string;
  resourceIds?: string[];
  status?: ServiceConnectionStatus;
};

export class ServiceConnectionFixture {
  static async create(prisma: PrismaService, overrides: ConnectionFields) {
    const userId = overrides.userId ?? (await UserFixture.create(prisma)).id;
    const accessToken = overrides.accessToken
      ? await encryptOAuthToken(overrides.accessToken)
      : null;
    const account = await prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: randomUUID(),
        providerId: overrides.serviceId,
        userId,
        accessToken,
      },
    });
    return prisma.serviceConnection.create({
      data: {
        userId,
        serviceId: overrides.serviceId,
        accountId: account.id,
        resourceIds: overrides.resourceIds ?? [],
        status: overrides.status ?? ServiceConnectionStatus.CONNECTED,
      },
    });
  }
}
