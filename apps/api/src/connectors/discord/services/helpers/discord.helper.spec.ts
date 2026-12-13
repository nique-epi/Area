import { DISCORD_RUN_ERRORS } from '@/connectors/discord/constants/discord.constants.ts';
import {
  channelIdOf,
  discordFailure,
  messageUrl,
} from '@/connectors/discord/services/helpers/discord.helper.ts';

describe('channelIdOf', () => {
  it.each(['12345678901234567', '12345678901234567890'])(
    'reads the id %s',
    (value) => {
      expect(channelIdOf(value)).toBe(value);
    },
  );

  it.each([
    ['16 digits', '1234567890123456'],
    ['21 digits', '123456789012345678901'],
    ['a channel name', '#bugs'],
    ['a link', 'https://discord.com/channels/1/2'],
    ['a number', 123456789],
  ])('refuses %s', (_label, value) => {
    expect(channelIdOf(value)).toBeNull();
  });
});

describe('discordFailure', () => {
  it.each([
    [400, DISCORD_RUN_ERRORS.badRequest],
    [401, DISCORD_RUN_ERRORS.unauthorized],
    [403, DISCORD_RUN_ERRORS.forbidden],
    [404, DISCORD_RUN_ERRORS.notFound],
    [429, DISCORD_RUN_ERRORS.rateLimited],
    [500, DISCORD_RUN_ERRORS.unavailable],
  ])('explains a %i', (status, message) => {
    expect(discordFailure(status)).toBe(message);
  });
});

describe('messageUrl', () => {
  it('opens the message in its server and channel', () => {
    expect(messageUrl('111', '222', '333')).toBe(
      'https://discord.com/channels/111/222/333',
    );
  });
});
