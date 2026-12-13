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

describe('Discord connector', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let registry: RegistryService;
  const discord = {
    channel: vi.fn<DiscordClient['channel']>(),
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
    discord.createMessage.mockReset();
    discord.channel.mockImplementation((id) =>
      Promise.resolve({ id, guild_id: SERVER_OF_CHANNEL[id] }),
    );
    let sent = 0;
    discord.createMessage.mockImplementation((channelId) => {
      sent += 1;
      return Promise.resolve({
        id: `30000000000000000${sent}`,
        channel_id: channelId,
      });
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
