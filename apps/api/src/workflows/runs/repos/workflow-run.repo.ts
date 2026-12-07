import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import {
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
}
