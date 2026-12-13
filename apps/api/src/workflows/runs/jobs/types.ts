import type { PublishedValues } from '@/connectors/registry/index.ts';

/** Data of the job that executes one run of a workflow. */
export type ExecuteRunJob = {
  runId: string;
  workflowId: string;
  trigger: PublishedValues;
};
