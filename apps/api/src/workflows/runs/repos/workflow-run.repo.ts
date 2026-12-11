import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import {
  type RunFailure,
  type StartedRun,
  type WorkflowRun,
  WorkflowRunStatus,
} from '@/workflows/runs/models/workflow-run.model.ts';

@Injectable()
export class WorkflowRunRepo {
  constructor(private readonly prisma: PrismaService) {}

  start(id: string, workflowId: string): Promise<StartedRun> {
    return this.prisma.workflowRun.upsert({
      where: { id },
      create: { id, workflowId, status: WorkflowRunStatus.RUNNING },
      update: {
        status: WorkflowRunStatus.RUNNING,
        endedAt: null,
        error: null,
        failedNodeId: null,
      },
      include: { workflow: true },
    });
  }

  succeed(id: string): Promise<WorkflowRun> {
    return this.prisma.workflowRun.update({
      where: { id },
      data: { status: WorkflowRunStatus.SUCCEEDED, endedAt: new Date() },
    });
  }

  fail(id: string, failure: RunFailure): Promise<WorkflowRun> {
    return this.prisma.workflowRun.update({
      where: { id },
      data: {
        status: WorkflowRunStatus.FAILED,
        endedAt: new Date(),
        ...failure,
      },
    });
  }
}
