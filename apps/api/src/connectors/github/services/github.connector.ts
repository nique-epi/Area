import {
  ConnectionsService,
  ServiceNotConnectedError,
} from '@/connections/index.ts';
import {
  ActionNotSupportedError,
  type ActionCall,
  Connector,
  type DetectedEvent,
  type ParameterSchema,
  type PublishedValues,
  type ReactionCall,
  ReactionNotSupportedError,
  type ServiceConnector,
  type ServiceDefinition,
} from '@/connectors/registry/index.ts';
import { RunError } from '@/workflows/runs/index.ts';
import {
  GithubApiError,
  GithubClient,
} from '@/connectors/github/clients/github.client.ts';
import {
  GITHUB_RUN_ERRORS,
  GITHUB_SERVICE_ID,
  GithubAction,
  GithubReaction,
} from '@/connectors/github/constants/github.constants.ts';
import type { Repository } from '@/connectors/github/models/github.model.ts';
import {
  githubFailure,
  mergedPullRequests,
  openedIssues,
  repositoryOf,
} from '@/connectors/github/services/helpers/github.helper.ts';

const repositoryParameter = {
  type: 'string',
  description: 'Repository, written owner/name.',
} as const;

const watchedRepository: ParameterSchema = {
  type: 'object',
  properties: { repository: repositoryParameter },
  required: ['repository'],
  additionalProperties: false,
};

/** GitHub: watches the issues and pull requests of a repository, and writes issues and comments for the owner of a workflow. */
@Connector()
export class GithubConnector implements ServiceConnector {
  constructor(
    private readonly client: GithubClient,
    private readonly connections: ConnectionsService,
  ) {}

  readonly definition: ServiceDefinition = {
    id: GITHUB_SERVICE_ID,
    name: 'GitHub',
    description: 'Code hosting, issues and pull requests.',
    actions: [
      {
        id: GithubAction.issueOpened,
        name: 'New issue',
        description: 'An issue was opened in a repository.',
        parameters: watchedRepository,
        publishes: [
          { key: 'number', type: 'number', description: 'Issue number.' },
          { key: 'title', type: 'string', description: 'Issue title.' },
          { key: 'body', type: 'string', description: 'Issue text.' },
          { key: 'url', type: 'string', description: 'Link to the issue.' },
          {
            key: 'author',
            type: 'string',
            description: 'Login of who opened it.',
          },
          {
            key: 'labels',
            type: 'string',
            description: 'Its labels, separated by commas.',
          },
        ],
      },
      {
        id: GithubAction.pullRequestMerged,
        name: 'Pull request merged',
        description: 'A pull request was merged in a repository.',
        parameters: watchedRepository,
        publishes: [
          {
            key: 'number',
            type: 'number',
            description: 'Pull request number.',
          },
          {
            key: 'title',
            type: 'string',
            description: 'Pull request title.',
          },
          {
            key: 'body',
            type: 'string',
            description: 'Pull request text.',
          },
          {
            key: 'url',
            type: 'string',
            description: 'Link to the pull request.',
          },
          {
            key: 'author',
            type: 'string',
            description: 'Login of who opened it.',
          },
          {
            key: 'base',
            type: 'string',
            description: 'Branch it was merged into.',
          },
          {
            key: 'head',
            type: 'string',
            description: 'Branch it was merged from.',
          },
        ],
      },
    ],
    reactions: [
      {
        id: GithubReaction.comment,
        name: 'Comment an issue',
        description: 'Posts a comment on an issue, as your GitHub account.',
        parameters: {
          type: 'object',
          properties: {
            repository: repositoryParameter,
            issue: {
              type: 'integer',
              description: 'Issue number.',
              minimum: 1,
            },
            text: { type: 'string', description: 'Text of the comment.' },
          },
          required: ['repository', 'issue', 'text'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'url', type: 'string', description: 'Link to the comment.' },
        ],
      },
      {
        id: GithubReaction.createIssue,
        name: 'Create an issue',
        description: 'Opens an issue in a repository, as your GitHub account.',
        parameters: {
          type: 'object',
          properties: {
            repository: repositoryParameter,
            title: { type: 'string', description: 'Title of the issue.' },
            body: { type: 'string', description: 'Text of the issue.' },
          },
          required: ['repository', 'title'],
          additionalProperties: false,
        },
        publishes: [
          { key: 'number', type: 'number', description: 'Issue number.' },
          { key: 'url', type: 'string', description: 'Link to the issue.' },
        ],
      },
    ],
  };

  async detect({
    action,
    parameters,
    userId,
  }: ActionCall): Promise<DetectedEvent[]> {
    if (action === GithubAction.issueOpened) {
      return this.onRepository(
        userId,
        parameters.repository,
        async (token, repository) =>
          openedIssues(await this.client.listIssues(token, repository)),
      );
    }
    if (action === GithubAction.pullRequestMerged) {
      return this.onRepository(
        userId,
        parameters.repository,
        async (token, repository) =>
          mergedPullRequests(
            await this.client.listClosedPullRequests(token, repository),
          ),
      );
    }
    throw new ActionNotSupportedError(GITHUB_SERVICE_ID, action);
  }

  async react({
    reaction,
    parameters,
    userId,
  }: ReactionCall): Promise<PublishedValues> {
    if (reaction === GithubReaction.comment) {
      return this.onRepository(
        userId,
        parameters.repository,
        async (token, repository) => {
          const comment = await this.client.createComment(
            token,
            repository,
            Number(parameters.issue),
            String(parameters.text),
          );
          return { url: comment.html_url };
        },
      );
    }
    if (reaction === GithubReaction.createIssue) {
      return this.onRepository(
        userId,
        parameters.repository,
        async (token, repository) => {
          const issue = await this.client.createIssue(
            token,
            repository,
            String(parameters.title),
            String(parameters.body ?? ''),
          );
          return { number: issue.number, url: issue.html_url };
        },
      );
    }
    throw new ReactionNotSupportedError(GITHUB_SERVICE_ID, reaction);
  }

  private onRepository<T>(
    userId: string,
    value: unknown,
    call: (token: string, repository: Repository) => Promise<T>,
  ): Promise<T> {
    const repository = repositoryOf(value);
    if (!repository) {
      throw new RunError(GITHUB_RUN_ERRORS.invalidRepository);
    }
    return this.attempt(async () =>
      call(
        await this.connections.accessToken(userId, GITHUB_SERVICE_ID),
        repository,
      ),
    );
  }

  private async attempt<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      if (error instanceof ServiceNotConnectedError) {
        throw new RunError(GITHUB_RUN_ERRORS.notConnected);
      }
      if (error instanceof GithubApiError) {
        throw new RunError(githubFailure(error.status));
      }
      throw error;
    }
  }
}
