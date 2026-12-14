import {
  ConnectionsService,
  ServiceNotConnectedError,
} from '@/connections/index.ts';
import {
  type ActionCall,
  ActionNotSupportedError,
  Connector,
  type DetectedEvent,
  type PublishedValues,
  type ReactionCall,
  ReactionNotSupportedError,
  type ServiceConnector,
  type ServiceDefinition,
} from '@/connectors/registry/index.ts';
import { RunError } from '@/workflows/runs/index.ts';
import {
  DiscordApiError,
  DiscordBotTokenMissingError,
  DiscordClient,
} from '@/connectors/discord/clients/discord.client.ts';
import {
  DISCORD_MESSAGE_MAX_LENGTH,
  DISCORD_RUN_ERRORS,
  DISCORD_SERVICE_ID,
  DiscordAction,
  DiscordReaction,
} from '@/connectors/discord/constants/discord.constants.ts';
import {
  channelIdOf,
  discordFailure,
  messageUrl,
  postedMessages,
} from '@/connectors/discord/services/helpers/discord.helper.ts';

type OwnedChannel = { channelId: string; guildId: string };

const channelParameter = {
  type: 'string',
  description: 'Id of the channel (Discord: Copy Channel ID).',
} as const;

/** Discord: the AREA bot reads and writes in the channels of the servers the owner of a workflow added it to. */
@Connector()
export class DiscordConnector implements ServiceConnector {
  constructor(
    private readonly client: DiscordClient,
    private readonly connections: ConnectionsService,
  ) {}

  readonly definition: ServiceDefinition = {
    id: DISCORD_SERVICE_ID,
    name: 'Discord',
    description: 'Chat servers, where the AREA bot reads and writes.',
    actions: [
      {
        id: DiscordAction.messagePosted,
        name: 'Message in a channel',
        description:
          'Someone wrote a message in a channel of a server you added the AREA bot to.',
        parameters: {
          type: 'object',
          properties: { channel: channelParameter },
          required: ['channel'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'message', type: 'string', description: 'Id of the message.' },
          { key: 'text', type: 'string', description: 'Text of the message.' },
          {
            key: 'author',
            type: 'string',
            description: 'Username of who wrote it.',
          },
          { key: 'url', type: 'string', description: 'Link to the message.' },
        ],
      },
    ],
    reactions: [
      {
        id: DiscordReaction.sendMessage,
        name: 'Send a message',
        description:
          'The AREA bot posts a message in a channel of a server you added it to.',
        parameters: {
          type: 'object',
          properties: {
            channel: channelParameter,
            text: {
              type: 'string',
              description: `Text of the message, ${DISCORD_MESSAGE_MAX_LENGTH} characters at most.`,
            },
          },
          required: ['channel', 'text'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'message', type: 'string', description: 'Id of the message.' },
          { key: 'url', type: 'string', description: 'Link to the message.' },
        ],
      },
    ],
  };

  async detect({
    action,
    parameters,
    userId,
  }: ActionCall): Promise<DetectedEvent[]> {
    if (action !== DiscordAction.messagePosted) {
      throw new ActionNotSupportedError(DISCORD_SERVICE_ID, action);
    }
    return this.attempt(async () => {
      const { channelId, guildId } = await this.ownedChannel(
        userId,
        parameters.channel,
      );
      return postedMessages(await this.client.messages(channelId), guildId);
    });
  }

  async react({
    reaction,
    parameters,
    userId,
  }: ReactionCall): Promise<PublishedValues> {
    if (reaction !== DiscordReaction.sendMessage) {
      throw new ReactionNotSupportedError(DISCORD_SERVICE_ID, reaction);
    }
    const text = String(parameters.text);
    if (text.length > DISCORD_MESSAGE_MAX_LENGTH) {
      throw new RunError(DISCORD_RUN_ERRORS.tooLong);
    }
    return this.attempt(async () => {
      const { channelId, guildId } = await this.ownedChannel(
        userId,
        parameters.channel,
      );
      const message = await this.client.createMessage(channelId, text);
      return {
        message: message.id,
        url: messageUrl(guildId, channelId, message.id),
      };
    });
  }

  private async ownedChannel(
    userId: string,
    value: unknown,
  ): Promise<OwnedChannel> {
    const channelId = channelIdOf(value);
    if (!channelId) {
      throw new RunError(DISCORD_RUN_ERRORS.invalidChannel);
    }
    const guildIds = await this.connections.resourceIds(
      userId,
      DISCORD_SERVICE_ID,
    );
    const { guild_id: guildId } = await this.client.channel(channelId);
    if (!guildId || !guildIds.includes(guildId)) {
      throw new RunError(DISCORD_RUN_ERRORS.foreignChannel);
    }
    return { channelId, guildId };
  }

  private async attempt<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      if (error instanceof ServiceNotConnectedError) {
        throw new RunError(DISCORD_RUN_ERRORS.notConnected);
      }
      if (error instanceof DiscordBotTokenMissingError) {
        throw new RunError(DISCORD_RUN_ERRORS.botNotConfigured);
      }
      if (error instanceof DiscordApiError) {
        throw new RunError(discordFailure(error.status));
      }
      throw error;
    }
  }
}
