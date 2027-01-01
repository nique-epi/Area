import { createHash, randomInt } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { symmetricDecrypt } from 'better-auth/crypto';
import request, { type Response } from 'supertest';
import type { Auth } from '@/auth/index.ts';
import { PrismaService } from '@/database/index.ts';
import {
  createAuthTestApp,
  deleteUser,
  signUpUser,
  TEST_PASSWORD,
  uniqueEmail,
} from '@test/test-helpers/auth-app.test-helper.ts';

const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_HOSTS = new Set(['github.com', 'api.github.com']);
const API_URL = process.env.BETTER_AUTH_URL ?? 'http://localhost:8080';
const DONE_URL = `${API_URL}/docs?plugged`;
const FAILED_URL = `${API_URL}/docs?failed`;
const SECRET = process.env.BETTER_AUTH_SECRET!;
const REFUSED_CODE = 'refused-code';

type CookieJar = Map<string, string>;

function keepCookies(jar: CookieJar, response: Response): void {
  for (const line of ([] as string[]).concat(
    response.headers['set-cookie'] ?? [],
  )) {
    const [pair] = line.split(';');
    const separator = pair.indexOf('=');
    jar.set(pair.slice(0, separator), pair.slice(separator + 1));
  }
}

function cookieHeader(jar: CookieJar): string {
  return [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
}

function authorizationUrl(response: Response): URL {
  return new URL((response.body as { url: string }).url);
}

function challengeOf(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

// GitHub as seen from the token exchange and the user endpoints. Every other
// host goes to the real fetch.
function fakeGitHub(email: string) {
  const githubId = randomInt(1, 2 ** 31);
  const verifiers: string[] = [];
  const issued: { accessToken: string; refreshToken: string }[] = [];
  const realFetch = globalThis.fetch;
  const spy = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => {
      const url = new URL(
        input instanceof Request ? input.url : input.toString(),
      );
      if (!GITHUB_HOSTS.has(url.hostname)) return realFetch(input, init);
      if (url.href === GITHUB_TOKEN_URL) {
        const body = new URLSearchParams(init?.body as string);
        verifiers.push(body.get('code_verifier') ?? '');
        if (body.get('code') === REFUSED_CODE) {
          return Response.json({ error: 'bad_verification_code' });
        }
        const tokens = {
          accessToken: `gho_${randomInt(1, 2 ** 31)}`,
          refreshToken: `ghr_${randomInt(1, 2 ** 31)}`,
        };
        issued.push(tokens);
        return Response.json({
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
          token_type: 'bearer',
          scope: 'read:user,repo,user:email',
        });
      }
      if (url.pathname === '/user/emails') {
        return Response.json([{ email, primary: true, verified: true }]);
      }
      return Response.json({ id: githubId, login: 'octo', email });
    });
  return { verifiers, issued, restore: () => spy.mockRestore() };
}

function fakeDiscord(email: string, guilds: (string | undefined)[]) {
  const discordId = String(randomInt(1, 2 ** 31));
  const realFetch = globalThis.fetch;
  const spy = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => {
      const url = new URL(
        input instanceof Request ? input.url : input.toString(),
      );
      if (url.hostname !== 'discord.com') return realFetch(input, init);
      if (url.pathname === '/api/oauth2/token') {
        const guild = guilds.shift();
        return Response.json({
          access_token: `discord_${randomInt(1, 2 ** 31)}`,
          token_type: 'Bearer',
          scope: 'identify email bot',
          ...(guild ? { guild: { id: guild, name: 'Bugs' } } : {}),
        });
      }
      return Response.json({
        id: discordId,
        username: 'octo',
        email,
        verified: true,
      });
    });
  return { restore: () => spy.mockRestore() };
}

describe('plugging a service in (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const alice = uniqueEmail();
  const bob = uniqueEmail();
  const jars = new Map<string, CookieJar>();

  async function signIn(email: string): Promise<CookieJar> {
    await signUpUser(app, email);
    await prisma.user.update({
      where: { email },
      data: { emailVerified: true },
    });
    const jar: CookieJar = new Map();
    keepCookies(
      jar,
      await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .send({ email, password: TEST_PASSWORD })
        .expect(200),
    );
    return jar;
  }

  async function startLink(
    jar: CookieJar,
    serviceId: string,
    provider = serviceId,
  ): Promise<Response> {
    const response = await request(app.getHttpServer())
      .post('/api/auth/link-social')
      .set('Cookie', cookieHeader(jar))
      .send({
        provider,
        callbackURL: DONE_URL,
        errorCallbackURL: FAILED_URL,
        disableRedirect: true,
        additionalData: { serviceId },
      })
      .expect(200);
    keepCookies(jar, response);
    return response;
  }

  function callback(jar: CookieJar, query: string, provider = 'github') {
    return request(app.getHttpServer())
      .get(`/api/auth/callback/${provider}?${query}`)
      .set('Cookie', cookieHeader(jar))
      .expect(302);
  }

  async function githubRows(email: string) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { email },
      include: {
        accounts: { where: { providerId: 'github' } },
        serviceConnections: true,
      },
    });
    return { accounts: user.accounts, connections: user.serviceConnections };
  }

  beforeAll(async () => {
    app = await createAuthTestApp();
    prisma = app.get(PrismaService);
    jars.set(alice, await signIn(alice));
    jars.set(bob, await signIn(bob));
  });

  afterAll(async () => {
    await deleteUser(app, alice);
    await deleteUser(app, bob);
    await app.close();
  });

  it('answers with the GitHub authorization URL, carrying a state and a PKCE challenge', async () => {
    const response = await startLink(jars.get(alice)!, 'github');

    const url = authorizationUrl(response);
    expect(url.origin + url.pathname).toBe(
      'https://github.com/login/oauth/authorize',
    );
    expect(url.searchParams.get('state')).toMatch(/^\S{32}$/);
    expect(url.searchParams.get('code_challenge')).toMatch(/^[\w-]{43}$/);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('scope')?.split(' ')).toContain('repo');
    expect(url.searchParams.get('redirect_uri')).toBe(
      `${API_URL}/api/auth/callback/github`,
    );
  });

  it('asks Discord for the bot with a PKCE challenge', async () => {
    const response = await startLink(jars.get(alice)!, 'discord');

    const url = authorizationUrl(response);
    expect(url.hostname).toBe('discord.com');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('scope')?.split(' ')).toEqual(
      expect.arrayContaining(['identify', 'email', 'bot']),
    );
    expect(url.searchParams.get('permissions')).toBe('68608');
  });

  it('keeps the scopes of the service, whatever the client asks', async () => {
    const jar = jars.get(alice)!;
    const response = await request(app.getHttpServer())
      .post('/api/auth/link-social')
      .set('Cookie', cookieHeader(jar))
      .send({
        provider: 'github',
        callbackURL: DONE_URL,
        disableRedirect: true,
        scopes: ['delete_repo'],
        additionalData: { serviceId: 'github' },
      })
      .expect(200);

    const scopes = authorizationUrl(response).searchParams.get('scope');
    expect(scopes?.split(' ')).not.toContain('delete_repo');
  });

  it.each([
    ['an unknown service', 'gitlab', 'github'],
    ['a service of another provider', 'discord', 'github'],
    ['no service', undefined, 'github'],
  ])('refuses %s', async (_, serviceId, provider) => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/link-social')
      .set('Cookie', cookieHeader(jars.get(alice)!))
      .send({ provider, callbackURL: DONE_URL, additionalData: { serviceId } })
      .expect(400);
    expect(response.body).toMatchObject({ code: 'UNKNOWN_OAUTH_SERVICE' });
  });

  it('refuses to start without a session', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/link-social')
      .send({ provider: 'github', additionalData: { serviceId: 'github' } })
      .expect(401);
  });

  it('never signs anyone in through a provider', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/sign-in/social')
      .send({ provider: 'github' })
      .expect(404);
  });

  describe('the return from GitHub', () => {
    let github: ReturnType<typeof fakeGitHub>;
    let aliceState: string;
    let aliceChallenge: string;

    beforeAll(async () => {
      github = fakeGitHub(alice);
      const url = authorizationUrl(await startLink(jars.get(alice)!, 'github'));
      aliceState = url.searchParams.get('state')!;
      aliceChallenge = url.searchParams.get('code_challenge')!;
    });

    afterAll(() => github.restore());

    it('refuses a return without a state, and writes nothing', async () => {
      const response = await callback(jars.get(alice)!, 'code=abc');

      expect(response.headers.location).toContain('error=state_not_found');
      expect(await githubRows(alice)).toEqual({
        accounts: [],
        connections: [],
      });
    });

    it('refuses an altered state, and writes nothing', async () => {
      const altered = `${aliceState.slice(0, -1)}${aliceState.endsWith('a') ? 'b' : 'a'}`;
      const response = await callback(
        jars.get(alice)!,
        `code=abc&state=${altered}`,
      );

      expect(response.headers.location).toContain('error=state_mismatch');
      expect(await githubRows(alice)).toEqual({
        accounts: [],
        connections: [],
      });
    });

    it("refuses another user's state, and writes nothing for either", async () => {
      await startLink(jars.get(bob)!, 'github');
      const response = await callback(
        jars.get(bob)!,
        `code=abc&state=${aliceState}`,
      );

      expect(response.headers.location).toContain('error=state_mismatch');
      expect(await githubRows(bob)).toEqual({ accounts: [], connections: [] });
      expect(await githubRows(alice)).toEqual({
        accounts: [],
        connections: [],
      });
      expect(github.verifiers).toEqual([]);
    });

    it('plugs GitHub in: the account holds the tokens, the connection points to it', async () => {
      const response = await callback(
        jars.get(alice)!,
        `code=abc&state=${aliceState}`,
      );

      expect(response.headers.location).toBe(DONE_URL);
      expect(github.verifiers).toHaveLength(1);
      expect(challengeOf(github.verifiers[0])).toBe(aliceChallenge);
      const { accounts, connections } = await githubRows(alice);
      expect(accounts).toHaveLength(1);
      expect(connections).toEqual([
        expect.objectContaining({
          serviceId: 'github',
          accountId: accounts[0].id,
          status: 'CONNECTED',
        }),
      ]);
    });

    it('stores only ciphertext that the Better Auth secret opens', async () => {
      const [{ accessToken, refreshToken }] = (await githubRows(alice))
        .accounts;
      const [tokens] = github.issued;

      expect(accessToken).not.toContain(tokens.accessToken);
      expect(refreshToken).not.toContain(tokens.refreshToken);
      expect(await symmetricDecrypt({ key: SECRET, data: accessToken! })).toBe(
        tokens.accessToken,
      );
      expect(await symmetricDecrypt({ key: SECRET, data: refreshToken! })).toBe(
        tokens.refreshToken,
      );
    });

    it('serves the token decrypted when a workflow asks for it', async () => {
      const [account] = (await githubRows(alice)).accounts;
      const { accessToken } = await app
        .get<AuthService<Auth>>(AuthService)
        .api.getAccessToken({
          body: { accountId: account.id, userId: account.userId },
        });

      expect(accessToken).toBe(github.issued[0].accessToken);
    });

    it('refuses the same state a second time', async () => {
      const response = await callback(
        jars.get(alice)!,
        `code=abc&state=${aliceState}`,
      );

      expect(response.headers.location).toContain('error=');
      expect(response.headers.location).not.toBe(DONE_URL);
    });

    it('plugging GitHub in again keeps one account and one connection', async () => {
      const jar = jars.get(alice)!;
      const state = authorizationUrl(
        await startLink(jar, 'github'),
      ).searchParams.get('state');
      await prisma.serviceConnection.updateMany({
        data: { status: 'NEEDS_RECONNECT' },
        where: { user: { email: alice } },
      });

      const response = await callback(jar, `code=def&state=${state}`);

      expect(response.headers.location).toBe(DONE_URL);
      const { accounts, connections } = await githubRows(alice);
      expect(accounts).toHaveLength(1);
      expect(connections).toEqual([
        expect.objectContaining({
          serviceId: 'github',
          accountId: accounts[0].id,
          status: 'CONNECTED',
        }),
      ]);
    });

    it('refuses a consent the user denied, and writes nothing', async () => {
      const state = authorizationUrl(
        await startLink(jars.get(bob)!, 'github'),
      ).searchParams.get('state');

      const response = await callback(
        jars.get(bob)!,
        `error=access_denied&state=${state}`,
      );

      expect(response.headers.location).toContain(FAILED_URL);
      expect(response.headers.location).toContain('error=access_denied');
      expect(await githubRows(bob)).toEqual({ accounts: [], connections: [] });
    });

    it('refuses a code GitHub rejects, and writes nothing', async () => {
      const state = authorizationUrl(
        await startLink(jars.get(bob)!, 'github'),
      ).searchParams.get('state');

      const response = await callback(
        jars.get(bob)!,
        `code=${REFUSED_CODE}&state=${state}`,
      );

      expect(response.headers.location).toContain(FAILED_URL);
      expect(response.headers.location).toContain('error=invalid_code');
      expect(await githubRows(bob)).toEqual({ accounts: [], connections: [] });
    });
  });

  describe('the return from Discord', () => {
    const firstGuild = '100000000000000001';
    const secondGuild = '100000000000000002';
    let discord: ReturnType<typeof fakeDiscord>;

    async function plugDiscord(): Promise<string | undefined> {
      const jar = jars.get(bob)!;
      const state = authorizationUrl(
        await startLink(jar, 'discord'),
      ).searchParams.get('state');
      const response = await callback(
        jar,
        `code=abc&state=${state}`,
        'discord',
      );
      return response.headers.location;
    }

    async function discordServers(): Promise<string[]> {
      const connection = await prisma.serviceConnection.findFirstOrThrow({
        where: { serviceId: 'discord', user: { email: bob } },
      });
      return connection.resourceIds;
    }

    beforeAll(() => {
      discord = fakeDiscord(bob, [firstGuild, secondGuild, undefined]);
    });

    afterAll(() => discord.restore());

    it('records the server the bot was added to', async () => {
      expect(await plugDiscord()).toBe(DONE_URL);

      expect(await discordServers()).toEqual([firstGuild]);
    });

    it('keeps the servers of earlier links when the bot joins another one', async () => {
      expect(await plugDiscord()).toBe(DONE_URL);

      expect(await discordServers()).toEqual([firstGuild, secondGuild]);
    });

    it('keeps the known servers when Discord names none', async () => {
      expect(await plugDiscord()).toBe(DONE_URL);

      expect(await discordServers()).toEqual([firstGuild, secondGuild]);
    });
  });
});
