import { DISCORD_RUN_ERRORS } from '@/connectors/discord/constants/discord.constants.ts';
import type { DiscordMessage } from '@/connectors/discord/models/discord.model.ts';
import {
  channelIdOf,
  discordFailure,
  messageUrl,
  postedMessages,
} from '@/connectors/discord/services/helpers/discord.helper.ts';

const message = (
  id: string,
  fields: Partial<DiscordMessage> = {},
): DiscordMessage => ({
  id,
  channel_id: '222',
  type: 0,
  content: 'Hello',
  author: { username: 'alice' },
  ...fields,
});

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

describe('postedMessages', () => {
  it('publishes what the message holds, identified by its Discord id', () => {
    expect(postedMessages([message('333')], '111')).toEqual([
      {
        externalId: '333',
        published: {
          message: '333',
          text: 'Hello',
          author: 'alice',
          url: 'https://discord.com/channels/111/222/333',
        },
      },
    ]);
  });

  it('gives the oldest message first, while Discord lists the newest first', () => {
    expect(
      postedMessages(
        [
          message('300000000000000010'),
          message('300000000000000009'),
          message('300000000000000002'),
        ],
        '111',
      ).map(({ externalId }) => externalId),
    ).toEqual([
      '300000000000000002',
      '300000000000000009',
      '300000000000000010',
    ]);
  });

  it('keeps a reply to a message', () => {
    expect(postedMessages([message('1', { type: 19 })], '111')).toHaveLength(1);
  });

  it.each([
    [
      'a bot, the AREA bot included',
      { author: { username: 'AREA', bot: true } },
    ],
    ['Discord itself, such as a member joining', { type: 7 }],
    ['Discord itself, such as a pinned message', { type: 6 }],
  ])('leaves out a message written by %s', (_label, fields) => {
    expect(postedMessages([message('1', fields)], '111')).toEqual([]);
  });
});
