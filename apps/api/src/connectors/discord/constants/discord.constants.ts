import { HttpStatus } from '@nestjs/common';
export const DISCORD_SERVICE_ID = 'discord';

export const DISCORD_API_URL = 'https://discord.com/api/v10';

export const DISCORD_WEB_URL = 'https://discord.com/channels';

export const DISCORD_USER_AGENT =
  'DiscordBot (https://github.com/nique-epi/Area, 1.0)';

export const DISCORD_TIMEOUT_MS = 10_000;

export const DISCORD_MESSAGE_MAX_LENGTH = 2_000;

export const MESSAGE_PAGE_SIZE = 50;

export const DiscordMessageType = {
  default: 0,
  reply: 19,
} as const;

export const USER_MESSAGE_TYPES: ReadonlySet<number> = new Set([
  DiscordMessageType.default,
  DiscordMessageType.reply,
]);

export const SNOWFLAKE_PATTERN = /^\d{17,20}$/;

export const DiscordAction = {
  messagePosted: 'message_posted',
} as const;

export const DiscordReaction = {
  sendMessage: 'send_message',
} as const;

export const DISCORD_RUN_ERRORS = {
  notConnected:
    'Add the AREA bot to a Discord server before running this workflow',
  invalidChannel: 'The channel must be the id of a Discord channel',
  foreignChannel:
    'This channel is not in a Discord server where you added the AREA bot',
  tooLong: `A Discord message holds at most ${DISCORD_MESSAGE_MAX_LENGTH} characters`,
  botNotConfigured: 'The AREA bot is not set up on this server',
  badRequest: 'Discord refused the message: check that its text is not empty',
  unauthorized: 'Discord refused the token of the AREA bot',
  forbidden:
    'The AREA bot lacks a permission in this channel: check its permissions there',
  notFound: 'Discord found no such channel',
  rateLimited: 'Discord asked AREA to slow down',
  unavailable: 'Discord did not answer the request',
} as const;

export const DISCORD_FAILURE_BY_STATUS: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: DISCORD_RUN_ERRORS.badRequest,
  [HttpStatus.UNAUTHORIZED]: DISCORD_RUN_ERRORS.unauthorized,
  [HttpStatus.FORBIDDEN]: DISCORD_RUN_ERRORS.forbidden,
  [HttpStatus.NOT_FOUND]: DISCORD_RUN_ERRORS.notFound,
  [HttpStatus.TOO_MANY_REQUESTS]: DISCORD_RUN_ERRORS.rateLimited,
};
