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

  async record(workflowId: string, externalEventId: string): Promise<void> {
    await this.prisma.processedEvent.createMany({
      data: [{ workflowId, externalEventId }],
      skipDuplicates: true,
    });
  }
}
