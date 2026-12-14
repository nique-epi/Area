import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { AboutResponseDto } from '@/about/validators/about.dto.ts';
import { AppModule } from '@/app.module.ts';
import type { CatalogResponseDto } from '@/connectors/catalog/validators/catalog.dto.ts';
import { DiscordConnector } from '@/connectors/discord/services/discord.connector.ts';
import { GithubConnector } from '@/connectors/github/services/github.connector.ts';
import {
  ClockConnector,
  EchoConnector,
  FakeConnectorsModule,
} from '@/connectors/registry/specs/fake-connectors.module.ts';

describe('service discovery (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, FakeConnectorsModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /about.json describes the client, the time and the services', async () => {
    const before = Math.floor(Date.now() / 1000);
    const response = await request(app.getHttpServer())
      .get('/about.json')
      .expect(200);
    const about = response.body as AboutResponseDto;

    expect(about.client.host).toMatch(/127\.0\.0\.1|::1/);
    expect(about.server.current_time).toBeGreaterThanOrEqual(before);
    expect(about.server.current_time).toBeLessThanOrEqual(
      Math.floor(Date.now() / 1000),
    );
    expect(about.server.services).toEqual([
      {
        name: 'clock',
        actions: [
          { name: 'minute_elapsed', description: 'A new minute started.' },
        ],
        reactions: [],
      },
      {
        name: 'discord',
        actions: [
          {
            name: 'message_posted',
            description:
              'Someone wrote a message in a channel of a server you added the AREA bot to.',
          },
        ],
        reactions: [
          {
            name: 'send_message',
            description:
              'The AREA bot posts a message in a channel of a server you added it to.',
          },
        ],
      },
      {
        name: 'echo',
        actions: [
          {
            name: 'message_received',
            description: 'A message reached a channel.',
          },
        ],
        reactions: [
          {
            name: 'send_message',
            description: 'Sends a message to a channel.',
          },
        ],
      },
      {
        name: 'github',
        actions: [
          {
            name: 'issue_opened',
            description: 'An issue was opened in a repository.',
          },
          {
            name: 'pull_request_merged',
            description: 'A pull request was merged in a repository.',
          },
        ],
        reactions: [
          {
            name: 'comment',
            description: 'Posts a comment on an issue, as your GitHub account.',
          },
          {
            name: 'create_issue',
            description:
              'Opens an issue in a repository, as your GitHub account.',
          },
        ],
      },
    ]);
  });

  it('GET /services gives each node with its parameters and published keys, and nothing else of the connector', async () => {
    const response = await request(app.getHttpServer())
      .get('/services')
      .expect(200);

    expect(response.body as CatalogResponseDto).toEqual({
      services: [
        { ...new ClockConnector().definition, oauthProvider: null },
        { ...app.get(DiscordConnector).definition, oauthProvider: 'discord' },
        { ...new EchoConnector().definition, oauthProvider: null },
        { ...app.get(GithubConnector).definition, oauthProvider: 'github' },
      ],
    });
  });
});
