import { Test, type TestingModule } from '@nestjs/testing';
import { ServiceConnectionStatus } from '@/connections/models/service-connection.model.ts';
import { ServiceConnectionFixture } from '@/connections/specs/service-connection.fixture.ts';
import {
  GithubApiError,
  GithubClient,
} from '@/connectors/github/clients/github.client.ts';
import { GITHUB_RUN_ERRORS } from '@/connectors/github/constants/github.constants.ts';
import { GithubModule } from '@/connectors/github/index.ts';
import type { GithubIssue } from '@/connectors/github/models/github.model.ts';
import {
  RegistryModule,
  RegistryService,
} from '@/connectors/registry/index.ts';
import { DatabaseModule, PrismaService } from '@/database/index.ts';
import { RunError } from '@/workflows/runs/index.ts';
import { UserFixture } from '@/workflows/runs/specs/workflow-run.fixture.ts';
import { truncateDatabase } from '@test/support/database.ts';

const TOKEN = 'gho_alice_token';

const openedIssue: GithubIssue = {
  id: 2_001,
  number: 12,
  title: 'Crash on start',
  body: null,
  html_url: 'https://github.com/area/app/issues/12',
  user: { login: 'alice' },
  labels: [{ name: 'bug' }],
};

describe('GitHub connector', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let registry: RegistryService;
  const github = {
    listIssues: vi.fn<GithubClient['listIssues']>(),
    createComment: vi.fn<GithubClient['createComment']>(),
  };

  const connectedUser = async () =>
    (
      await ServiceConnectionFixture.create(prisma, {
        serviceId: 'github',
        accessToken: TOKEN,
      })
    ).userId;

  const watch = (userId: string, repository: unknown = 'area/app') =>
    registry.detect('github', {
      action: 'issue_opened',
      parameters: { repository: repository as string },
      userId,
    });

  const comment = (userId: string) =>
    registry.react('github', {
      reaction: 'comment',
      parameters: { repository: 'area/app', issue: 12, text: 'On it' },
      userId,
    });

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule, RegistryModule, GithubModule],
    })
      .overrideProvider(GithubClient)
      .useValue(github)
      .compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
    registry = moduleRef.get(RegistryService);
  });

  beforeEach(async () => {
    await truncateDatabase(prisma);
    github.listIssues.mockReset();
    github.createComment.mockReset();
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  describe('happy path', () => {
    it('lists the issues of the repository with the token of the owner, and publishes the new ones', async () => {
      const userId = await connectedUser();
      github.listIssues.mockResolvedValue([
        openedIssue,
        { ...openedIssue, id: 2_002, number: 13, pull_request: {} },
      ]);

      const events = await watch(userId);

      expect(github.listIssues).toHaveBeenCalledExactlyOnceWith(TOKEN, {
        owner: 'area',
        name: 'app',
      });
      expect(events).toEqual([
        {
          externalId: '2001',
          published: {
            number: 12,
            title: 'Crash on start',
            body: '',
            url: 'https://github.com/area/app/issues/12',
            author: 'alice',
            labels: 'bug',
          },
        },
      ]);
    });

    it('comments the issue as the owner, and publishes the link to the comment', async () => {
      const userId = await connectedUser();
      github.createComment.mockResolvedValue({
        id: 9,
        html_url: 'https://github.com/area/app/issues/12#issuecomment-9',
      });

      const published = await comment(userId);

      expect(github.createComment).toHaveBeenCalledExactlyOnceWith(
        TOKEN,
        { owner: 'area', name: 'app' },
        12,
        'On it',
      );
      expect(published).toEqual({
        url: 'https://github.com/area/app/issues/12#issuecomment-9',
      });
    });
  });

  describe('edge cases', () => {
    it('refuses a user who never plugged GitHub in, even when another user did', async () => {
      await connectedUser();
      const stranger = (await UserFixture.create(prisma)).id;

      await expect(comment(stranger)).rejects.toThrow(
        new RunError(GITHUB_RUN_ERRORS.notConnected),
      );
      expect(github.createComment).not.toHaveBeenCalled();
    });

    it('refuses a connection GitHub stopped accepting', async () => {
      const { userId } = await ServiceConnectionFixture.create(prisma, {
        serviceId: 'github',
        accessToken: TOKEN,
        status: ServiceConnectionStatus.NEEDS_RECONNECT,
      });

      await expect(watch(userId)).rejects.toThrow(
        new RunError(GITHUB_RUN_ERRORS.notConnected),
      );
      expect(github.listIssues).not.toHaveBeenCalled();
    });

    it('refuses a repository not written owner/name, without asking GitHub', async () => {
      const userId = await connectedUser();

      await expect(watch(userId, 'area')).rejects.toThrow(
        new RunError(GITHUB_RUN_ERRORS.invalidRepository),
      );
      expect(github.listIssues).not.toHaveBeenCalled();
    });

    it('tells the owner when GitHub does not find the issue', async () => {
      const userId = await connectedUser();
      github.createComment.mockRejectedValue(new GithubApiError(404));

      await expect(comment(userId)).rejects.toThrow(
        new RunError(GITHUB_RUN_ERRORS.notFound),
      );
    });

    it('lets an unexpected failure through, for the run to hide its details', async () => {
      const userId = await connectedUser();
      const failure = new TypeError('fetch failed');
      github.listIssues.mockRejectedValue(failure);

      await expect(watch(userId)).rejects.toBe(failure);
    });
  });
});
