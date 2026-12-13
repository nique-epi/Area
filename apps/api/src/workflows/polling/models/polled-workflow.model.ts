import type { Workflow } from '@generated/prisma/client.ts';

/** What a poll reads of a workflow. */
export type PolledWorkflow = Pick<
  Workflow,
  'enabled' | 'definition' | 'watchedTrigger' | 'updatedAt'
>;
