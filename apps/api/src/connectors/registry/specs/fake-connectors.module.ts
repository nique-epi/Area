import { Module } from '@nestjs/common';
import { Connector } from '@/connectors/registry/decorators/connector.decorator.ts';
import type {
  ActionCall,
  DetectedEvent,
  PublishedValues,
  ReactionCall,
  ServiceConnector,
  ServiceDefinition,
} from '@/connectors/registry/models/connector.model.ts';

/** Test connector that detects the messages it is given and keeps those it is asked to send. */
@Connector()
export class EchoConnector implements ServiceConnector {
  readonly received = new Map<PublishedValues[string], DetectedEvent[]>();
  readonly sent: ReactionCall[] = [];

  readonly watched: ActionCall[] = [];

  detect(call: ActionCall): Promise<DetectedEvent[]> {
    this.watched.push(call);
    return Promise.resolve(this.received.get(call.parameters.channel) ?? []);
  }

  react(call: ReactionCall): Promise<PublishedValues> {
    this.sent.push(call);
    return Promise.resolve({});
  }

  readonly definition: ServiceDefinition = {
    id: 'echo',
    name: 'Echo',
    description: 'Test service that repeats what it receives.',
    actions: [
      {
        id: 'message_received',
        name: 'Message received',
        description: 'A message reached a channel.',
        parameters: {
          type: 'object',
          properties: {
            channel: { type: 'string', description: 'Channel to watch.' },
          },
          required: ['channel'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'text', type: 'string', description: 'Text of the message.' },
        ],
      },
    ],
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
        publishes: [],
      },
    ],
  };
}

/** Test connector that only describes its service: it detects and carries out nothing. */
@Connector()
export class ClockConnector implements ServiceConnector {
  readonly definition: ServiceDefinition = {
    id: 'clock',
    name: 'Clock',
    description: 'Test service that ticks every minute.',
    actions: [
      {
        id: 'minute_elapsed',
        name: 'Minute elapsed',
        description: 'A new minute started.',
        parameters: {
          type: 'object',
          properties: {},
          required: [],
          additionalProperties: false,
        },
        publishes: [
          {
            key: 'minute',
            type: 'number',
            description: 'Minute of the hour.',
          },
        ],
      },
    ],
    reactions: [],
  };
}

/** Registers the test connectors the way a real connector module does. */
@Module({ providers: [EchoConnector, ClockConnector] })
export class FakeConnectorsModule {}
