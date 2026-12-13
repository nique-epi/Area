import { Test, type TestingModule } from '@nestjs/testing';
import { ServiceConnectionFixture } from '@/connections/specs/service-connection.fixture.ts';
import {
  DiscordApiError,
  DiscordBotTokenMissingError,
  DiscordClient,
} from '@/connectors/discord/clients/discord.client.ts';
import {
  DISCORD_MESSAGE_MAX_LENGTH,
  DISCORD_RUN_ERRORS,
} from '@/connectors/discord/constants/discord.constants.ts';
import { DiscordModule } from '@/connectors/discord/index.ts';
import type { DiscordMessage } from '@/connectors/discord/models/discord.model.ts';
import {
  RegistryModule,
  RegistryService,
} from '@/connectors/registry/index.ts';
import { DatabaseModule, PrismaService } from '@/database/index.ts';
import { RunError } from '@/workflows/runs/index.ts';
import { UserFixture } from '@/workflows/runs/specs/workflow-run.fixture.ts';
import { truncateDatabase } from '@test/support/database.ts';

const OWN_SERVER = '100000000000000001';
const OTHER_SERVER = '100000000000000002';
const OWN_CHANNEL = '200000000000000001';
const OTHER_CHANNEL = '200000000000000002';

const SERVER_OF_CHANNEL: Record<string, string | undefined> = {
  [OWN_CHANNEL]: OWN_SERVER,
  [OTHER_CHANNEL]: OTHER_SERVER,
};

const message = (
  id: string,
  fields: Partial<DiscordMessage> = {},
): DiscordMessage => ({
  id,
  channel_id: OWN_CHANNEL,
  type: 0,
  content: 'The app crashes on start',
  author: { id: '400000000000000001', username: 'alice' },
  ...fields,
});

describe('Discord connector', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let registry: RegistryService;
  const discord = {
    channel: vi.fn<DiscordClient['channel']>(),
    messages: vi.fn<DiscordClient['messages']>(),
    createMessage: vi.fn<DiscordClient['createMessage']>(),
  };

  const ownerOfServer = async (serverId = OWN_SERVER) =>
    (
      await ServiceConnectionFixture.create(prisma, {
        serviceId: 'discord',
        resourceIds: [serverId],
      })
    ).userId;

  const send = (userId: string, channel: string, text = 'Bug opened') =>
    registry.react('discord', {
      reaction: 'send_message',
      parameters: { channel, text },
      userId,
    });

  const watch = (userId: string, channel: string) =>
    registry.detect('discord', {
      action: 'message_posted',
      parameters: { channel },
      userId,
    });

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule, RegistryModule, DiscordModule],
    })
      .overrideProvider(DiscordClient)
      .useValue(discord)
      .compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
    registry = moduleRef.get(RegistryService);
  });

  beforeEach(async () => {
    await truncateDatabase(prisma);
    discord.channel.mockReset();
    discord.messages.mockReset();
    discord.createMessage.mockReset();
    discord.channel.mockImplementation((id) =>
      Promise.resolve({ id, guild_id: SERVER_OF_CHANNEL[id] }),
    );
    let sent = 0;
    discord.createMessage.mockImplementation((channelId, content) => {
      sent += 1;
      return Promise.resolve(
        message(`30000000000000000${sent}`, {
          channel_id: channelId,
          content,
          author: { id: '500000000000000001', username: 'AREA', bot: true },
        }),
      );
    });
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  describe('happy path', () => {
    it('posts in a channel of a server the owner added the bot to, and publishes a link to the message', async () => {
      const userId = await ownerOfServer();

      const published = await send(userId, OWN_CHANNEL);

      expect(discord.createMessage).toHaveBeenCalledExactlyOnceWith(
        OWN_CHANNEL,
        'Bug opened',
      );
      expect(published).toEqual({
        message: '300000000000000001',
        url: `https://discord.com/channels/${OWN_SERVER}/${OWN_CHANNEL}/300000000000000001`,
      });
    });

    it(`posts a message of exactly ${DISCORD_MESSAGE_MAX_LENGTH} characters`, async () => {
      const userId = await ownerOfServer();

      await send(userId, OWN_CHANNEL, 'a'.repeat(DISCORD_MESSAGE_MAX_LENGTH));

      expect(discord.createMessage).toHaveBeenCalledOnce();
    });
  });

  describe('message in a channel', () => {
    it('lists the messages of a channel of the owner, and publishes those people wrote, oldest first', async () => {
      const userId = await ownerOfServer();
      discord.messages.mockResolvedValue([
        message('300000000000000004', {
          author: { id: '500000000000000001', username: 'AREA', bot: true },
        }),
        message('300000000000000003', {
          content: 'Fixed by restarting',
          author: { id: '400000000000000002', username: 'bob' },
        }),
        message('300000000000000002', { type: 7, content: '' }),
        message('300000000000000001'),
      ]);

      const events = await watch(userId, OWN_CHANNEL);

      expect(discord.messages).toHaveBeenCalledExactlyOnceWith(OWN_CHANNEL);
      expect(events).toEqual([
        {
          externalId: '300000000000000001',
          published: {
            message: '300000000000000001',
            text: 'The app crashes on start',
            author: 'alice',
            url: `https://discord.com/channels/${OWN_SERVER}/${OWN_CHANNEL}/300000000000000001`,
          },
        },
        {
          externalId: '300000000000000003',
          published: {
            message: '300000000000000003',
            text: 'Fixed by restarting',
            author: 'bob',
            url: `https://discord.com/channels/${OWN_SERVER}/${OWN_CHANNEL}/300000000000000003`,
          },
        },
      ]);
    });

    it('refuses to read a channel of a server another user added the bot to', async () => {
      await ownerOfServer(OTHER_SERVER);
      const userId = await ownerOfServer();

      await expect(watch(userId, OTHER_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.foreignChannel),
      );
      expect(discord.messages).not.toHaveBeenCalled();
    });

    it('refuses a user who never added the bot, without asking Discord', async () => {
      const userId = (await UserFixture.create(prisma)).id;

      await expect(watch(userId, OWN_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.notConnected),
      );
      expect(discord.channel).not.toHaveBeenCalled();
    });

    it('tells the owner when the bot may not read the channel', async () => {
      const userId = await ownerOfServer();
      discord.messages.mockRejectedValue(new DiscordApiError(403));

      await expect(watch(userId, OWN_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.forbidden),
      );
    });
  });

  describe('edge cases', () => {
    it('refuses a channel of a server another user added the bot to', async () => {
      await ownerOfServer(OTHER_SERVER);
      const userId = await ownerOfServer();

      await expect(send(userId, OTHER_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.foreignChannel),
      );
      expect(discord.createMessage).not.toHaveBeenCalled();
    });

    it('refuses a channel outside any server', async () => {
      const userId = await ownerOfServer();
      discord.channel.mockResolvedValue({ id: OWN_CHANNEL });

      await expect(send(userId, OWN_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.foreignChannel),
      );
      expect(discord.createMessage).not.toHaveBeenCalled();
    });

    it('refuses a user who never added the bot, without asking Discord', async () => {
      const userId = (await UserFixture.create(prisma)).id;

      await expect(send(userId, OWN_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.notConnected),
      );
      expect(discord.channel).not.toHaveBeenCalled();
    });

    it('refuses a channel that is not a Discord id, without asking Discord', async () => {
      const userId = await ownerOfServer();

      await expect(send(userId, '#bugs')).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.invalidChannel),
      );
      expect(discord.channel).not.toHaveBeenCalled();
    });

    it(`refuses a message longer than ${DISCORD_MESSAGE_MAX_LENGTH} characters`, async () => {
      const userId = await ownerOfServer();

      await expect(
        send(userId, OWN_CHANNEL, 'a'.repeat(DISCORD_MESSAGE_MAX_LENGTH + 1)),
      ).rejects.toThrow(new RunError(DISCORD_RUN_ERRORS.tooLong));
      expect(discord.createMessage).not.toHaveBeenCalled();
    });

    it('tells the owner when the bot may not write in the channel', async () => {
      const userId = await ownerOfServer();
      discord.createMessage.mockRejectedValue(new DiscordApiError(403));

      await expect(send(userId, OWN_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.forbidden),
      );
    });

    it('tells the owner when the server has no bot token', async () => {
      const userId = await ownerOfServer();
      discord.channel.mockRejectedValue(new DiscordBotTokenMissingError());

      await expect(send(userId, OWN_CHANNEL)).rejects.toThrow(
        new RunError(DISCORD_RUN_ERRORS.botNotConfigured),
      );
    });
  });
});
