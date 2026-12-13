import { defineRequestState } from '@better-auth/core/context';

const linkedResources = defineRequestState<string[]>(() => []);

/** Keeps, for the rest of the OAuth callback, what the user handed to AREA on the provider. */
export function noteLinkedResources(resourceIds: string[]): Promise<void> {
  return linkedResources.set(resourceIds);
}

/** What the user handed to AREA on the provider during this OAuth callback. */
export function linkedResourcesOfCallback(): Promise<string[]> {
  return linkedResources.get();
}
