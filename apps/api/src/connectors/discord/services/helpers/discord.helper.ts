import {
  DISCORD_FAILURE_BY_STATUS,
  DISCORD_RUN_ERRORS,
  DISCORD_WEB_URL,
  SNOWFLAKE_PATTERN,
} from '@/connectors/discord/constants/discord.constants.ts';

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
