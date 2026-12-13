import type { WorkflowDefinition } from '@/workflows/definitions/index.ts';

export type { Workflow } from '@generated/prisma/client.ts';

/** The fields of a workflow its owner writes. */
export type WorkflowFields = {
  name: string;
  definition: WorkflowDefinition;
  enabled: boolean;
};

/** What an update writes: the owner's fields, and the watch to start over. */
export type WorkflowChanges = Partial<WorkflowFields> & {
  watchedTrigger?: null;
};
