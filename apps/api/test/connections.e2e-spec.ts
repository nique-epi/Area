import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '@/database/index.ts';
import {
  createAuthTestApp,
  deleteUser,
  signInVerifiedUser,
  uniqueEmail,
} from '@test/test-helpers/auth-app.test-helper.ts';

describe('connections (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: { cookie: string; userId: string };
  let stranger: { cookie: string; userId: string };
  const ownerEmail = uniqueEmail();
  const strangerEmail = uniqueEmail();

  const list = (cookie: string) =>
    request(app.getHttpServer()).get('/connections').set('Cookie', cookie);

  beforeAll(async () => {
    app = await createAuthTestApp();
    prisma = app.get(PrismaService);
    owner = await signInVerifiedUser(app, ownerEmail);
    stranger = await signInVerifiedUser(app, strangerEmail);
  });

  afterEach(async () => {
    await prisma.serviceConnection.deleteMany({
      where: { userId: { in: [owner.userId, stranger.userId] } },
    });
  });

  afterAll(async () => {
    await deleteUser(app, ownerEmail);
    await deleteUser(app, strangerEmail);
    await app.close();
  });

  it('refuses the list without a session', async () => {
    await request(app.getHttpServer()).get('/connections').expect(401);
  });

  it('answers an empty list to a user who plugged nothing in', async () => {
    const response = await list(owner.cookie).expect(200);

    expect(response.body).toEqual([]);
  });

  it('lists the services of the user by id, with their state and nothing else', async () => {
    await prisma.serviceConnection.createMany({
      data: [
        {
          userId: owner.userId,
          serviceId: 'github',
          status: 'NEEDS_RECONNECT',
        },
        { userId: owner.userId, serviceId: 'discord' },
      ],
    });

    const response = await list(owner.cookie).expect(200);

    expect(response.body).toEqual([
      { serviceId: 'discord', status: 'CONNECTED' },
      { serviceId: 'github', status: 'NEEDS_RECONNECT' },
    ]);
  });

  it("never lists another user's services", async () => {
    await prisma.serviceConnection.create({
      data: { userId: stranger.userId, serviceId: 'github' },
    });

    const mine = await list(owner.cookie).expect(200);
    const theirs = await list(stranger.cookie).expect(200);

    expect(mine.body).toEqual([]);
    expect(theirs.body).toEqual([{ serviceId: 'github', status: 'CONNECTED' }]);
  });
});
