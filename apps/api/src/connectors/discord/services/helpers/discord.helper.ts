import type { DetectedEvent } from '@/connectors/registry/index.ts';
import {
  DISCORD_FAILURE_BY_STATUS,
  DISCORD_RUN_ERRORS,
  DISCORD_WEB_URL,
  SNOWFLAKE_PATTERN,
  USER_MESSAGE_TYPES,
} from '@/connectors/discord/constants/discord.constants.ts';
import type { DiscordMessage } from '@/connectors/discord/models/discord.model.ts';

/** Reads a channel parameter, or gives null when it is not a Discord id. */
export function channelIdOf(value: unknown): string | null {
  return typeof value === 'string' && SNOWFLAKE_PATTERN.test(value)
    ? value
    : null;
}

/** The text shown to the owner of a workflow when Discord answers a failure status. */
export function discordFailure(status: number): string {
  return DISCORD_FAILURE_BY_STATUS[status] ?? DISCORD_RUN_ERRORS.unavailable;
}

/** The link that opens a message of a server in Discord. */
export function messageUrl(
  guildId: string,
  channelId: string,
  messageId: string,
): string {
  return `${DISCORD_WEB_URL}/${guildId}/${channelId}/${messageId}`;
}

/** The messages people wrote among what Discord lists, oldest first, as events that start a run. */
export function postedMessages(
  listed: DiscordMessage[],
  guildId: string,
): DetectedEvent[] {
  return listed
    .filter(
      (message) => USER_MESSAGE_TYPES.has(message.type) && !message.author.bot,
    )
    .toSorted((first, second) => Number(BigInt(first.id) - BigInt(second.id)))
    .map((message) => ({
      externalId: message.id,
      published: {
        message: message.id,
        text: message.content,
        author: message.author.username,
        url: messageUrl(guildId, message.channel_id, message.id),
      },
    }));
}
