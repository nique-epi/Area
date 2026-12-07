import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { AboutResponseDto } from '../src/about/validators/about.dto.js';
import { AppModule } from '../src/app.module.js';
import { FakeConnectorsModule } from '../src/connectors/registry/specs/connector.fixture.js';

describe('service discovery (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, FakeConnectorsModule],
    }).compile();
    app = moduleRef.createNestApplication();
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
});
