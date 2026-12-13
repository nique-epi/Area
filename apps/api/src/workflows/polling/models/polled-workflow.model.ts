import type { Workflow } from '@generated/prisma/client.ts';

/** What a poll reads of a workflow. */
export type PolledWorkflow = Pick<
  Workflow,
  'userId' | 'enabled' | 'definition' | 'watchedTrigger' | 'updatedAt'
>;
