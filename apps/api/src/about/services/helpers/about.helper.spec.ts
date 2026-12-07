import type { ServiceDefinition } from '@/connectors/registry/index.ts';
import { toAboutResponse } from '@/about/services/helpers/about.helper.ts';

const github: ServiceDefinition = {
  id: 'github',
  name: 'GitHub',
  description: 'Code hosting and issues.',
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
      publishes: [{ key: 'title', type: 'string', description: 'Issue title' }],
    },
  ],
  reactions: [],
};

describe('toAboutResponse', () => {
  it('describes the client, the time in whole Unix seconds and each service by its ids and node descriptions', () => {
    expect(toAboutResponse('10.0.0.7', [github], 1_765_065_600_999)).toEqual({
      client: { host: '10.0.0.7' },
      server: {
        current_time: 1_765_065_600,
        services: [
          {
            name: 'github',
            actions: [
              {
                name: 'issue_opened',
                description: 'An issue was opened in a repository.',
              },
            ],
            reactions: [],
          },
        ],
      },
    });
  });
});
