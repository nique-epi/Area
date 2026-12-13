import { createHash } from 'node:crypto';
import type { DetectedEvent } from '@/connectors/registry/index.ts';
import type { TriggerNode } from '@/workflows/definitions/index.ts';

const SCOPE_LENGTH = 32;

/** Names what a trigger watches, from its service, action and parameters. */
export function triggerScope({
  service,
  action,
  parameters,
}: TriggerNode): string {
  const sorted = Object.entries(parameters).toSorted(([a], [b]) =>
    a < b ? -1 : 1,
  );
  return createHash('sha256')
    .update(JSON.stringify([service, action, sorted]))
    .digest('hex')
    .slice(0, SCOPE_LENGTH);
}

/** Prefixes the id of an event with the scope of its trigger. */
export function scopedEvent(
  scope: string,
  event: DetectedEvent,
): DetectedEvent {
  return { ...event, externalId: `${scope}:${event.externalId}` };
}
