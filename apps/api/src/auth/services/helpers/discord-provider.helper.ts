import type { GenericOAuthConfig } from 'better-auth/plugins/generic-oauth';
import {
  DISCORD_API_URL,
  DISCORD_AUTHORIZATION_URL,
  DISCORD_TOKEN_URL,
} from '@/auth/constants/auth.constants.ts';

type DiscordUser = {
  id: string;
  username: string;
  email?: string | null;
  verified?: boolean;
  avatar?: string | null;
};

/**
 * Discord through Generic OAuth: Better Auth's built-in Discord provider
 * sends no PKCE challenge, the generic one does.
 */
export function discordProvider(): GenericOAuthConfig<'discord'> {
  return {
    providerId: 'discord',
    clientId: process.env.DISCORD_CLIENT_ID ?? '',
    clientSecret: process.env.DISCORD_CLIENT_SECRET ?? '',
    authorizationUrl: DISCORD_AUTHORIZATION_URL,
    tokenUrl: DISCORD_TOKEN_URL,
    scopes: ['identify', 'email'],
    pkce: true,
    disableSignUp: true,
    async getUserInfo(tokens) {
      const response = await fetch(`${DISCORD_API_URL}/users/@me`, {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      });
      if (!response.ok) return null;
      const user = (await response.json()) as DiscordUser;
      return {
        id: user.id,
        name: user.username,
        email: user.email ?? undefined,
        emailVerified: user.verified ?? false,
        image: user.avatar ?? undefined,
      };
    },
  };
}
