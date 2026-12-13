import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import type {
  Workflow,
  WorkflowFields,
} from '@/workflows/library/models/workflow.model.ts';

@Injectable()
export class WorkflowRepo {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, fields: WorkflowFields): Promise<Workflow> {
    return this.prisma.workflow.create({ data: { userId, ...fields } });
  }

  listOwned(userId: string): Promise<Workflow[]> {
    return this.prisma.workflow.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  findOwned(id: string, userId: string): Promise<Workflow | null> {
    return this.prisma.workflow.findFirst({ where: { id, userId } });
  }

  async updateOwned(
    id: string,
    userId: string,
    fields: Partial<WorkflowFields>,
  ): Promise<Workflow | null> {
    const [workflow] = await this.prisma.workflow.updateManyAndReturn({
      where: { id, userId },
      data: fields,
    });
    return workflow ?? null;
  }

  /** Sets the state of a workflow and keeps its modification date, even when it is modified meanwhile. */
  async switchOwned(
    id: string,
    userId: string,
    enabled: boolean | undefined,
  ): Promise<Workflow | null> {
    let current = await this.findOwned(id, userId);
    while (current) {
      const { updatedAt } = current;
      const [switched] = await this.prisma.workflow.updateManyAndReturn({
        where: { id, userId, updatedAt },
        data: { enabled, updatedAt },
      });
      if (switched) {
        return switched;
      }
      current = await this.findOwned(id, userId);
    }
    return null;
  }

  async deleteOwned(id: string, userId: string): Promise<boolean> {
    const { count } = await this.prisma.workflow.deleteMany({
      where: { id, userId },
    });
    return count === 1;
  }
}
