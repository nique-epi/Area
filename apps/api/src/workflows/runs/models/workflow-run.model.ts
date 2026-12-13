import type { WorkflowRun } from '@generated/prisma/client.ts';

export type { Workflow, WorkflowRun } from '@generated/prisma/client.ts';
export { WorkflowRunStatus } from '@generated/prisma/client.ts';

/** Where a page of runs resumes: the last run of the previous page. */
export type RunCursor = { startedAt: Date; id: string };

/** One page of the runs of a workflow, newest first. */
export type RunPage = { runs: WorkflowRun[]; next: RunCursor | null };

/** Why a run stopped, and on which node when one is to blame. */
export type RunFailure = { failedNodeId: string | null; error: string };
