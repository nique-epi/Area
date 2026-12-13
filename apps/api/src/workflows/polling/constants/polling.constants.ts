/** How often an enabled workflow's trigger is polled. */
export const POLL_INTERVAL_MS = 60_000;

/** Which finished polls stay in the queue: none that succeeded, the last failures. */
export const POLL_JOB_RETENTION = {
  removeOnComplete: true,
  removeOnFail: { count: 100 },
};
