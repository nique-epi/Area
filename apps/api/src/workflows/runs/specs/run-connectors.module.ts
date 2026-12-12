import { Module } from '@nestjs/common';
import {
  Connector,
  type PublishedValues,
  type ReactionCall,
  type ServiceConnector,
  type ServiceDefinition,
} from '@/connectors/registry/index.ts';
import { RunError } from '@/workflows/runs/index.ts';

/** Test connector of an issue tracker that keeps the comments it is asked to post. */
@Connector()
export class TrackerConnector implements ServiceConnector {
  readonly calls: ReactionCall[] = [];

  readonly definition: ServiceDefinition = {
    id: 'tracker',
    name: 'Tracker',
    description: 'Test service that tracks issues.',
    actions: [
      {
        id: 'issue_opened',
        name: 'Issue opened',
        description: 'An issue was opened in a repository.',
        parameters: {
          type: 'object',
          properties: {
            repository: { type: 'string', description: 'Repository to watch.' },
          },
          required: ['repository'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'title', type: 'string', description: 'Title of the issue.' },
          { key: 'number', type: 'number', description: 'Issue number.' },
        ],
      },
    ],
    reactions: [
      {
        id: 'comment',
        name: 'Comment',
        description: 'Comments an issue.',
        parameters: {
          type: 'object',
          properties: {
            issue: { type: 'integer', description: 'Issue number.' },
            text: { type: 'string', description: 'Text of the comment.' },
          },
          required: ['issue', 'text'],
          additionalProperties: false,
        },
        publishes: [],
      },
    ],
  };

  react(call: ReactionCall): Promise<PublishedValues> {
    this.calls.push(call);
    return Promise.resolve({});
  }
}

/** Test connector of a chat that keeps the messages it is asked to send and refuses one channel. */
@Connector()
export class ChatConnector implements ServiceConnector {
  static readonly CLOSED_CHANNEL = 'closed';

  static readonly BROKEN_CHANNEL = 'broken';

  readonly calls: ReactionCall[] = [];

  readonly definition: ServiceDefinition = {
    id: 'chat',
    name: 'Chat',
    description: 'Test service that sends messages.',
    actions: [],
    reactions: [
      {
        id: 'send_message',
        name: 'Send a message',
        description: 'Sends a message to a channel.',
        parameters: {
          type: 'object',
          properties: {
            channel: { type: 'string', description: 'Channel to write to.' },
            text: { type: 'string', description: 'Text to send.' },
          },
          required: ['channel', 'text'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'message', type: 'string', description: 'Id of the message.' },
        ],
      },
    ],
  };

  react(call: ReactionCall): Promise<PublishedValues> {
    this.calls.push(call);
    if (call.parameters.channel === ChatConnector.CLOSED_CHANNEL) {
      return Promise.reject(new RunError('the channel is closed'));
    }
    if (call.parameters.channel === ChatConnector.BROKEN_CHANNEL) {
      return Promise.reject(new Error('ECONNRESET at /app/src/chat.ts:12'));
    }
    return Promise.resolve({ message: `m-${this.calls.length}` });
  }
}

/** Registers the connectors the runs are tested with. */
@Module({ providers: [TrackerConnector, ChatConnector] })
export class RunConnectorsModule {}
