import type { Messages } from 'next-intl';

export const CONNECTION_ERROR_PARAM = 'error';

const DENIED_CODE = 'access_denied';

const LINKED_ELSEWHERE_CODE = 'account_already_linked_to_different_user';

export type ConnectionError = keyof Messages['Services']['errors'];

export function connectionErrorOf(code: string | null): ConnectionError | null {
  if (code === null) return null;
  if (code === DENIED_CODE) return 'denied';
  if (code === LINKED_ELSEWHERE_CODE) return 'linkedElsewhere';
  return 'failed';
}
