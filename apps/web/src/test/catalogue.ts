import type { CatalogServiceDto } from '@/lib/api-client';

export const SERVICES: CatalogServiceDto[] = [
  {
    id: 'github',
    name: 'GitHub',
    description: 'Code hosting and issues.',
    oauthProvider: 'github',
    actions: [
      {
        id: 'issue_opened',
        name: 'Issue opened',
        description: 'An issue was opened in a repository.',
        parameters: {
          type: 'object',
          properties: {
            repository: { type: 'string', description: 'owner/name' },
          },
          required: ['repository'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'title', type: 'string', description: 'Issue title' },
          { key: 'number', type: 'number', description: 'Issue number' },
          { key: 'locked', type: 'boolean', description: 'Issue is locked' },
        ],
      },
    ],
    reactions: [
      {
        id: 'comment_issue',
        name: 'Comment an issue',
        description: 'Writes a comment on an issue.',
        parameters: {
          type: 'object',
          properties: {
            body: { type: 'string', description: 'Text of the comment.' },
          },
          required: ['body'],
          additionalProperties: false,
        },
        publishes: [],
      },
    ],
  },
  {
    id: 'discord',
    name: 'Discord',
    description: 'Chat platform for communities.',
    oauthProvider: 'discord',
    actions: [],
    reactions: [
      {
        id: 'send_message',
        name: 'Send a message',
        description: 'Sends a message to a channel.',
        parameters: {
          type: 'object',
          properties: {
            text: { type: 'string', description: 'Text of the message.' },
            mood: {
              type: 'string',
              description: 'Color of the message.',
              enum: ['calm', 'urgent'],
            },
            repeat: {
              type: 'integer',
              description: 'Times it is sent.',
              minimum: 1,
            },
            silent: { type: 'boolean', description: 'Notifies nobody.' },
          },
          required: ['text'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'message_id', type: 'string', description: 'Message id' },
        ],
      },
    ],
  },
];
