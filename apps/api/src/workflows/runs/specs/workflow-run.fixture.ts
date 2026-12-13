import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/database/index.ts';
import type { WorkflowRun } from '@/workflows/runs/models/workflow-run.model.ts';

type RunFields = Partial<
  Pick<
    WorkflowRun,
    'workflowId' | 'status' | 'startedAt' | 'endedAt' | 'error' | 'failedNodeId'
  >
>;

export class UserFixture {
  static create(prisma: PrismaService) {
    const id = randomUUID();
    return prisma.user.create({
      data: { id, name: `User ${id}`, email: `${id}@example.test` },
    });
  }
}

export class WorkflowFixture {
  static async create(
    prisma: PrismaService,
    overrides: { userId?: string; definition?: object } = {},
  ) {
    const userId = overrides.userId ?? (await UserFixture.create(prisma)).id;
    return prisma.workflow.create({
      data: {
        userId,
        name: `Workflow ${randomUUID()}`,
        definition: overrides.definition ?? {},
        enabled: false,
      },
    });
  }
}

export class WorkflowRunFixture {
  static async create(prisma: PrismaService, overrides: RunFields = {}) {
    const workflowId =
      overrides.workflowId ?? (await WorkflowFixture.create(prisma)).id;
    return prisma.workflowRun.create({
      data: { status: 'SUCCEEDED', ...overrides, workflowId },
    });
  }
}
