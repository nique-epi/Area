import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/index.ts';
import {
  type RunCursor,
  type RunFailure,
  type Workflow,
  type WorkflowRun,
  WorkflowRunStatus,
} from '@/workflows/runs/models/workflow-run.model.ts';

@Injectable()
export class WorkflowRunRepo {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Writes the run as RUNNING if it is new. Returns false when the run already
   * ended: a job delivered again must not execute its reactions a second time.
   */
  async start(id: string, workflowId: string): Promise<boolean> {
    await this.prisma.workflowRun.createMany({
      data: [{ id, workflowId, status: WorkflowRunStatus.RUNNING }],
      skipDuplicates: true,
    });
    const run = await this.prisma.workflowRun.findUniqueOrThrow({
      where: { id },
    });
    return run.status === WorkflowRunStatus.RUNNING;
  }

  /** Ends a RUNNING run; a run that already ended keeps its first outcome. */
  async succeed(id: string): Promise<void> {
    await this.prisma.workflowRun.updateMany({
      where: { id, status: WorkflowRunStatus.RUNNING },
      data: { status: WorkflowRunStatus.SUCCEEDED, endedAt: new Date() },
    });
  }

  /** Ends a RUNNING run; a run that already ended keeps its first outcome. */
  async fail(id: string, failure: RunFailure): Promise<void> {
    await this.prisma.workflowRun.updateMany({
      where: { id, status: WorkflowRunStatus.RUNNING },
      data: {
        status: WorkflowRunStatus.FAILED,
        endedAt: new Date(),
        ...failure,
      },
    });
  }

  /** Writes a run that failed before any reaction: its trigger could not be read. */
  async failBeforeStart(
    workflowId: string,
    failure: RunFailure,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.workflowRun.create({
      data: {
        workflowId,
        status: WorkflowRunStatus.FAILED,
        startedAt: now,
        endedAt: now,
        ...failure,
      },
    });
  }

  workflowOf(workflowId: string): Promise<Workflow> {
    return this.prisma.workflow.findUniqueOrThrow({
      where: { id: workflowId },
    });
  }

  /**
   * The runs of a workflow, newest first, from the one after `after`. The
   * `lte` bound lets the index start at the cursor instead of the newest run.
   */
  listOf(
    workflowId: string,
    take: number,
    after?: RunCursor,
  ): Promise<WorkflowRun[]> {
    return this.prisma.workflowRun.findMany({
      where: {
        workflowId,
        ...(after && {
          startedAt: { lte: after.startedAt },
          OR: [
            { startedAt: { lt: after.startedAt } },
            { id: { lt: after.id } },
          ],
        }),
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take,
    });
  }
}
