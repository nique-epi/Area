import type { WorkflowDefinition } from '@/workflows/definitions/index.ts';

export type { Workflow } from '@generated/prisma/client.ts';

/** The fields of a workflow its owner writes. */
export type WorkflowFields = {
  name: string;
  definition: WorkflowDefinition;
  enabled: boolean;
};
