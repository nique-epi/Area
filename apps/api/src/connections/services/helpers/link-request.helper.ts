import {
  OAUTH_SERVICES,
  type OAuthServiceSettings,
} from '@/connections/constants/connections.constants.ts';

/** Settings of a service plugged in through the given provider, or null. */
export function resolveLinkRequest(
  serviceId: unknown,
  provider: unknown,
): OAuthServiceSettings | null {
  if (
    typeof serviceId !== 'string' ||
    !Object.hasOwn(OAUTH_SERVICES, serviceId)
  ) {
    return null;
  }
  const settings = OAUTH_SERVICES[serviceId];
  return settings.provider === provider ? settings : null;
}
