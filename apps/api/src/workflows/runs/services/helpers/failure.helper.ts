import {
  RUN_ERROR_MAX_LENGTH,
  RUN_INTERNAL_ERROR_MESSAGE,
} from '@/workflows/runs/constants/runs.constants.ts';

const NULL_CHARACTER = '\u0000';

/** A failure whose message the owner of the run may read in its history. */
export class RunError extends Error {
  override name = 'RunError';
}

/**
 * The text stored for a failed run. Only a RunError keeps its message: any
 * other error may carry a file path or a piece of code, so it is replaced.
 * PostgreSQL refuses the null character in a text column, so it is dropped.
 */
export function failureMessage(error: unknown): string {
  if (!(error instanceof RunError)) {
    return RUN_INTERNAL_ERROR_MESSAGE;
  }
  return error.message
    .replaceAll(NULL_CHARACTER, '')
    .slice(0, RUN_ERROR_MAX_LENGTH);
}
