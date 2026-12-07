import { Injectable, Module } from '@nestjs/common';
import { Connector } from '../decorators/connector.decorator.js';
import type {
  NodeDefinition,
  ServiceConnector,
} from '../models/connector.model.js';

/** Test connector that receives and sends messages on a channel. */
@Connector()
@Injectable()
export class EchoConnector implements ServiceConnector {
  readonly id = 'echo';
  readonly name = 'Echo';
  readonly description = 'Test service that repeats what it receives.';
  readonly actions: NodeDefinition[] = [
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
  ];
  readonly reactions: NodeDefinition[] = [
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
  ];
}

/** Test connector with one action and no reaction. */
@Connector()
@Injectable()
export class ClockConnector implements ServiceConnector {
  readonly id = 'clock';
  readonly name = 'Clock';
  readonly description = 'Test service that ticks every minute.';
  readonly actions: NodeDefinition[] = [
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
        { key: 'minute', type: 'number', description: 'Minute of the hour.' },
      ],
    },
  ];
  readonly reactions: NodeDefinition[] = [];
}

/** Registers the test connectors the way a real connector module does. */
@Module({ providers: [EchoConnector, ClockConnector] })
export class FakeConnectorsModule {}
