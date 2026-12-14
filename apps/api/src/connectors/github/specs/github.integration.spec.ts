import { Test, type TestingModule } from '@nestjs/testing';
import { ServiceConnectionStatus } from '@/connections/models/service-connection.model.ts';
import { ServiceConnectionFixture } from '@/connections/specs/service-connection.fixture.ts';
import {
  GithubApiError,
  GithubClient,
} from '@/connectors/github/clients/github.client.ts';
import { GITHUB_RUN_ERRORS } from '@/connectors/github/constants/github.constants.ts';
import { GithubModule } from '@/connectors/github/index.ts';
import type {
  GithubIssue,
  GithubPullRequest,
} from '@/connectors/github/models/github.model.ts';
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
  created_at: '2026-12-13T10:00:00Z',
};

const mergedPullRequest: GithubPullRequest = {
  id: 5_001,
  number: 21,
  title: 'Fix the crash on start',
  body: 'Closes 12',
  html_url: 'https://github.com/area/app/pull/21',
  user: { login: 'bob' },
  merged_at: '2026-12-13T10:00:00Z',
  base: { ref: 'main' },
  head: { ref: 'fix/crash' },
};

describe('GitHub connector', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let registry: RegistryService;
  const github = {
    listIssues: vi.fn<GithubClient['listIssues']>(),
    listClosedPullRequests: vi.fn<GithubClient['listClosedPullRequests']>(),
    createIssue: vi.fn<GithubClient['createIssue']>(),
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

  const watchMerges = (userId: string) =>
    registry.detect('github', {
      action: 'pull_request_merged',
      parameters: { repository: 'area/app' },
      userId,
    });

  const openIssue = (userId: string, parameters: Record<string, unknown>) =>
    registry.react('github', {
      reaction: 'create_issue',
      parameters: { repository: 'area/app', ...parameters },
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
    github.listClosedPullRequests.mockReset();
    github.createIssue.mockReset();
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

  describe('pull request merged', () => {
    it('lists the closed pull requests with the token of the owner, and publishes the merged ones', async () => {
      const userId = await connectedUser();
      github.listClosedPullRequests.mockResolvedValue([
        { ...mergedPullRequest, id: 5_002, number: 22, merged_at: null },
        mergedPullRequest,
      ]);

      const events = await watchMerges(userId);

      expect(github.listClosedPullRequests).toHaveBeenCalledExactlyOnceWith(
        TOKEN,
        { owner: 'area', name: 'app' },
      );
      expect(events).toEqual([
        {
          externalId: '5001',
          published: {
            number: 21,
            title: 'Fix the crash on start',
            body: 'Closes 12',
            url: 'https://github.com/area/app/pull/21',
            author: 'bob',
            base: 'main',
            head: 'fix/crash',
          },
        },
      ]);
    });

    it('refuses a user who never plugged GitHub in, without asking GitHub', async () => {
      const stranger = (await UserFixture.create(prisma)).id;

      await expect(watchMerges(stranger)).rejects.toThrow(
        new RunError(GITHUB_RUN_ERRORS.notConnected),
      );
      expect(github.listClosedPullRequests).not.toHaveBeenCalled();
    });
  });

  describe('create an issue', () => {
    beforeEach(() => {
      github.createIssue.mockResolvedValue({
        number: 14,
        html_url: 'https://github.com/area/app/issues/14',
      });
    });

    it('opens the issue as the owner, and publishes its number and link', async () => {
      const userId = await connectedUser();

      const published = await openIssue(userId, {
        title: 'Crash on start',
        body: 'Seen by alice',
      });

      expect(github.createIssue).toHaveBeenCalledExactlyOnceWith(
        TOKEN,
        { owner: 'area', name: 'app' },
        'Crash on start',
        'Seen by alice',
      );
      expect(published).toEqual({
        number: 14,
        url: 'https://github.com/area/app/issues/14',
      });
    });

    it('opens an issue without text when the workflow gives none', async () => {
      const userId = await connectedUser();

      await openIssue(userId, { title: 'Crash on start' });

      expect(github.createIssue).toHaveBeenCalledExactlyOnceWith(
        TOKEN,
        { owner: 'area', name: 'app' },
        'Crash on start',
        '',
      );
    });

    it('tells the owner when issues are disabled on the repository', async () => {
      const userId = await connectedUser();
      github.createIssue.mockRejectedValue(new GithubApiError(410));

      await expect(openIssue(userId, { title: 'Crash' })).rejects.toThrow(
        new RunError(GITHUB_RUN_ERRORS.gone),
      );
    });

    it('refuses a repository not written owner/name, without asking GitHub', async () => {
      const userId = await connectedUser();

      await expect(
        openIssue(userId, { repository: 'area', title: 'Crash' }),
      ).rejects.toThrow(new RunError(GITHUB_RUN_ERRORS.invalidRepository));
      expect(github.createIssue).not.toHaveBeenCalled();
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
