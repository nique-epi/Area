import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import type { PolledWorkflow } from '@/workflows/polling/models/polled-workflow.model.ts';

@Injectable()
export class PolledWorkflowRepo {
  constructor(private readonly prisma: PrismaService) {}

  find(id: string): Promise<PolledWorkflow | null> {
    return this.prisma.workflow.findUnique({
      where: { id },
      select: { enabled: true, definition: true },
    });
  }

  async enabledIds(): Promise<string[]> {
    const workflows = await this.prisma.workflow.findMany({
      where: { enabled: true },
      select: { id: true },
    });
    return workflows.map(({ id }) => id);
  }
}
