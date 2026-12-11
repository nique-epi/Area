import { RUN_ERROR_MAX_LENGTH } from '@/workflows/runs/constants/runs.constants.ts';

/** The text stored for a failed run, cut to what the history keeps. */
export function failureMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, RUN_ERROR_MAX_LENGTH);
}
