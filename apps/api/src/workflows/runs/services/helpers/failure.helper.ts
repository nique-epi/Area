import {
  ReactionNotSupportedError,
  UnknownServiceError,
} from '@/connectors/registry/index.ts';
import {
  ConditionTypeError,
  InvalidDefinitionException,
  MissingValueError,
} from '@/workflows/definitions/index.ts';
import {
  RUN_ERROR_MAX_LENGTH,
  RUN_INTERNAL_ERROR_MESSAGE,
} from '@/workflows/runs/constants/runs.constants.ts';

const NULL_CHARACTER = '\u0000';

/** A failure whose message the owner of the run may read in its history. */
export class RunError extends Error {
  override name = 'RunError';
}

const READABLE = [
  RunError,
  ConditionTypeError,
  InvalidDefinitionException,
  MissingValueError,
  ReactionNotSupportedError,
  UnknownServiceError,
];

/**
 * The text the owner of a run may read about an error, or null when the error
 * may carry a file path or a piece of code. PostgreSQL refuses the null
 * character in a text column, so it is dropped.
 */
export function ownerMessage(error: unknown): string | null {
  if (!READABLE.some((kind) => error instanceof kind)) {
    return null;
  }
  return (error as Error).message
    .replaceAll(NULL_CHARACTER, '')
    .slice(0, RUN_ERROR_MAX_LENGTH);
}

/** The text stored for a failed run: the owner's message, or the internal error text. */
export function failureMessage(error: unknown): string {
  return ownerMessage(error) ?? RUN_INTERNAL_ERROR_MESSAGE;
}
