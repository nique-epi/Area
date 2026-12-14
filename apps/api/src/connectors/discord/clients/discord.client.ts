import { Injectable } from '@nestjs/common';
import {
  DISCORD_API_URL,
  DISCORD_TIMEOUT_MS,
  DISCORD_USER_AGENT,
  MESSAGE_PAGE_SIZE,
} from '@/connectors/discord/constants/discord.constants.ts';
import type {
  DiscordChannel,
  DiscordMessage,
} from '@/connectors/discord/models/discord.model.ts';

/** Error thrown when the Discord API answers a request with a failure status. */
export class DiscordApiError extends Error {
  override readonly name = 'DiscordApiError';

  constructor(readonly status: number) {
    super(`Discord answered ${status}`);
  }
}

/** Error thrown when the server has no token for the AREA bot. */
export class DiscordBotTokenMissingError extends Error {
  override readonly name = 'DiscordBotTokenMissingError';

  constructor() {
    super('DISCORD_BOT_TOKEN is not set');
  }
}

/** Calls the Discord API as the AREA bot. */
@Injectable()
export class DiscordClient {
  channel(channelId: string): Promise<DiscordChannel> {
    return this.request(`/channels/${channelId}`);
  }

  messages(channelId: string): Promise<DiscordMessage[]> {
    const query = new URLSearchParams({ limit: String(MESSAGE_PAGE_SIZE) });
    return this.request(`/channels/${channelId}/messages?${query}`);
  }

  createMessage(channelId: string, content: string): Promise<DiscordMessage> {
    return this.request(`/channels/${channelId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
    });
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) {
      throw new DiscordBotTokenMissingError();
    }
    const response = await fetch(`${DISCORD_API_URL}${path}`, {
      ...init,
      headers: {
        authorization: `Bot ${token}`,
        'content-type': 'application/json',
        'user-agent': DISCORD_USER_AGENT,
      },
      signal: AbortSignal.timeout(DISCORD_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new DiscordApiError(response.status);
    }
    return (await response.json()) as T;
  }
}
