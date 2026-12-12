import type { Locale } from 'next-intl';
import { getPathname } from '@/i18n/navigation';
import { VERIFY_EMAIL_PATH } from '@/lib/routes';

export const WITH_SESSION_COOKIE = {
  credentials: 'include',
} as const satisfies RequestInit;

export const VERIFIED_PARAM = 'verified';

export const VERIFIED_VALUE = '1';

export function verifyEmailCallbackUrl(locale: Locale): string {
  const path = getPathname({ href: VERIFY_EMAIL_PATH, locale });
  const query = new URLSearchParams({ [VERIFIED_PARAM]: VERIFIED_VALUE });
  return `${window.location.origin}${path}?${query}`;
}
