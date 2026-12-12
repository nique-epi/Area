import { z } from 'zod';
import type { RunCursor } from '@/workflows/runs/models/workflow-run.model.ts';

// No run starts before 1970, and PostgreSQL refuses the year 0000.
const EARLIEST_RUN_START = new Date(0);

const cursorSchema = z.tuple([
  z.iso.datetime().refine((value) => new Date(value) >= EARLIEST_RUN_START),
  z.uuid(),
]);

/** Writes a cursor as an opaque base64url token. */
export function encodeRunCursor({ startedAt, id }: RunCursor): string {
  return Buffer.from(JSON.stringify([startedAt.toISOString(), id])).toString(
    'base64url',
  );
}

/**
 * Reads a token in the format encodeRunCursor writes; null when it is malformed.
 * It checks the format only: it cannot tell whether this server wrote the token.
 */
export function decodeRunCursor(token: string): RunCursor | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  const result = cursorSchema.safeParse(parsed);
  if (!result.success) {
    return null;
  }
  const [startedAt, id] = result.data;
  return { startedAt: new Date(startedAt), id };
}
