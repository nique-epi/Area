import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { AboutResponseDto } from '@/about/validators/about.dto.ts';
import { AppModule } from '@/app.module.ts';
import type { CatalogResponseDto } from '@/connectors/catalog/validators/catalog.dto.ts';
import {
  ClockConnector,
  EchoConnector,
  FakeConnectorsModule,
} from '@/connectors/registry/specs/fake-connectors.module.ts';
import { FakeOAuthConnectorsModule } from '@/connectors/registry/specs/fake-oauth-connectors.module.ts';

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
    ]);
  });

  it('GET /services gives each node with its parameters and published keys, and nothing else of the connector', async () => {
    const response = await request(app.getHttpServer())
      .get('/services')
      .expect(200);

    expect(response.body as CatalogResponseDto).toEqual({
      services: [
        { ...new ClockConnector().definition, oauthProvider: null },
        { ...new EchoConnector().definition, oauthProvider: null },
      ],
    });
  });
});

describe('services plugged in through OAuth (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, FakeConnectorsModule, FakeOAuthConnectorsModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /services gives the provider of a service that connects through OAuth, and null to the others', async () => {
    const response = await request(app.getHttpServer())
      .get('/services')
      .expect(200);

    const { services } = response.body as CatalogResponseDto;
    expect(
      services.map(({ id, oauthProvider }) => ({ id, oauthProvider })),
    ).toEqual([
      { id: 'clock', oauthProvider: null },
      { id: 'echo', oauthProvider: null },
      { id: 'github', oauthProvider: 'github' },
    ]);
  });
});
