import type { Messages } from 'next-intl';

export const CONNECTION_ERROR_PARAM = 'error';

export type ConnectionError = keyof Messages['Services']['errors'];

const CONNECTION_ERRORS = new Map<string, ConnectionError>([
  ['access_denied', 'denied'],
  ['account_already_linked_to_different_user', 'linkedElsewhere'],
]);

export function connectionErrorOf(code: string | null): ConnectionError | null {
  if (code === null) return null;
  return CONNECTION_ERRORS.get(code) ?? 'failed';
}
