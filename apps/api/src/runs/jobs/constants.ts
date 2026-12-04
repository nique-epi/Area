export const RUNS_QUEUE = 'workflow-runs';

export const EXECUTE_RUN_JOB = 'execute-run';

const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 3600;

/** How long a finished job stays in Redis, during which its id cannot be queued again. */
export const RUN_JOB_RETENTION = { age: SEVEN_DAYS_IN_SECONDS };
