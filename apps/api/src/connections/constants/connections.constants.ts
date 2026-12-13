export const OAUTH_PROVIDER_IDS = ['github', 'discord', 'google'] as const;

/** Better Auth provider id a service connects through. */
export type OAuthProviderId = (typeof OAUTH_PROVIDER_IDS)[number];

/** What a service asks its provider for when a user plugs it in. */
export type OAuthServiceSettings = {
  provider: OAuthProviderId;
  scopes: string[];
  authorizationParams?: Record<string, string>;
};

// View Channel (1 << 10) + Send Messages (1 << 11) + Read Message History (1 << 16).
export const DISCORD_BOT_PERMISSIONS = String(
  (1 << 10) | (1 << 11) | (1 << 16),
);

/** Services plugged in through OAuth2, keyed by the id /about.json exposes. */
export const OAUTH_SERVICES: Record<string, OAuthServiceSettings> = {
  github: { provider: 'github', scopes: ['repo'] },
  discord: {
    provider: 'discord',
    scopes: ['bot'],
    authorizationParams: { permissions: DISCORD_BOT_PERMISSIONS },
  },
};

/** Key under which the service id rides the OAuth state (server context). */
export const OAUTH_SERVICE_CONTEXT_KEY = 'serviceId';

export const UNKNOWN_OAUTH_SERVICE_ERROR = {
  code: 'UNKNOWN_OAUTH_SERVICE',
  message: 'This service cannot be connected through this provider',
};

export const CONNECTIONS_PATH = 'connections';
