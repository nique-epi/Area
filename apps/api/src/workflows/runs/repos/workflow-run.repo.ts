import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import {
  type RunCursor,
  type WorkflowRun,
  WorkflowRunStatus,
} from '@/workflows/runs/models/workflow-run.model.ts';

@Injectable()
export class WorkflowRunRepo {
  constructor(private readonly prisma: PrismaService) {}

  start(id: string, workflowId: string): Promise<WorkflowRun> {
    return this.prisma.workflowRun.upsert({
      where: { id },
      create: { id, workflowId, status: WorkflowRunStatus.RUNNING },
      update: { status: WorkflowRunStatus.RUNNING, endedAt: null, error: null },
    });
  }

  succeed(id: string): Promise<WorkflowRun> {
    return this.prisma.workflowRun.update({
      where: { id },
      data: { status: WorkflowRunStatus.SUCCEEDED, endedAt: new Date() },
    });
  }

  fail(id: string, error: string): Promise<WorkflowRun> {
    return this.prisma.workflowRun.update({
      where: { id },
      data: { status: WorkflowRunStatus.FAILED, endedAt: new Date(), error },
    });
  }

  /** The runs of a workflow, newest first, from the one after `after`. */
  listOf(
    workflowId: string,
    take: number,
    after?: RunCursor,
  ): Promise<WorkflowRun[]> {
    return this.prisma.workflowRun.findMany({
      where: {
        workflowId,
        ...(after && {
          OR: [
            { startedAt: { lt: after.startedAt } },
            { startedAt: after.startedAt, id: { lt: after.id } },
          ],
        }),
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take,
    });
  }
}
