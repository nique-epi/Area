import type { Workflow, WorkflowRun } from '@generated/prisma/client.ts';

export type { WorkflowRun } from '@generated/prisma/client.ts';
export { WorkflowRunStatus } from '@generated/prisma/client.ts';

/** A run with the workflow it executes. */
export type StartedRun = WorkflowRun & { workflow: Workflow };

/** Why a run stopped, and on which node when one is to blame. */
export type RunFailure = { failedNodeId: string | null; error: string };
