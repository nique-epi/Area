import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';

@Injectable()
export class ProcessedEventRepo {
  constructor(private readonly prisma: PrismaService) {}

  async processedAmong(
    workflowId: string,
    externalEventIds: string[],
  ): Promise<string[]> {
    const events = await this.prisma.processedEvent.findMany({
      where: { workflowId, externalEventId: { in: externalEventIds } },
      select: { externalEventId: true },
    });
    return events.map(({ externalEventId }) => externalEventId);
  }

  async record(workflowId: string, externalEventIds: string[]): Promise<void> {
    await this.prisma.processedEvent.createMany({
      data: externalEventIds.map((externalEventId) => ({
        workflowId,
        externalEventId,
      })),
      skipDuplicates: true,
    });
  }
}
