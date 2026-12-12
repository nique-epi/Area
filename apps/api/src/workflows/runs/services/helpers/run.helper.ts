import { createHash } from 'node:crypto';

const NAME_BASED_VERSION = 0x50;
const RFC_VARIANT = 0x80;
const UUID_BYTES = 16;

/** Gives the run of one event of a workflow the same id every time: a name-based UUID (version 5) of the event id, in the namespace of the workflow id. */
export function eventRunId(workflowId: string, externalId: string): string {
  const bytes = createHash('sha1')
    .update(Buffer.from(workflowId.replaceAll('-', ''), 'hex'))
    .update(externalId)
    .digest()
    .subarray(0, UUID_BYTES);
  bytes[6] = (bytes[6] & 0x0f) | NAME_BASED_VERSION;
  bytes[8] = (bytes[8] & 0x3f) | RFC_VARIANT;
  const hex = bytes.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
