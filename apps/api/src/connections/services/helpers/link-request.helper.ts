import {
  OAUTH_SERVICES,
  type OAuthProviderId,
  type OAuthServiceSettings,
} from '@/connections/constants/connections.constants.ts';

function settingsOf(serviceId: unknown): OAuthServiceSettings | null {
  return typeof serviceId === 'string' &&
    Object.hasOwn(OAUTH_SERVICES, serviceId)
    ? OAUTH_SERVICES[serviceId]
    : null;
}

/** Settings of a service plugged in through the given provider, or null. */
export function resolveLinkRequest(
  serviceId: unknown,
  provider: unknown,
): OAuthServiceSettings | null {
  const settings = settingsOf(serviceId);
  return settings && settings.provider === provider ? settings : null;
}

/** Provider a service is plugged in through, or null when it needs no connection. */
export function oauthProviderOf(serviceId: string): OAuthProviderId | null {
  return settingsOf(serviceId)?.provider ?? null;
}
