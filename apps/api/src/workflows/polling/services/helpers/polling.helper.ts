import { createHash } from 'node:crypto';
import type { DetectedEvent } from '@/connectors/registry/index.ts';
import type { TriggerNode } from '@/workflows/definitions/index.ts';

const SCOPE_LENGTH = 32;

/** Names what a trigger watches: the same service, action and parameters give the same scope, whatever the order of the parameters. */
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

/** Puts the scope of the trigger in front of the id the service gave, so two triggers never share an event id. */
export function scopedEvent(
  scope: string,
  event: DetectedEvent,
): DetectedEvent {
  return { ...event, externalId: `${scope}:${event.externalId}` };
}
