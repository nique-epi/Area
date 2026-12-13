import {
  ConnectionsService,
  ServiceNotConnectedError,
} from '@/connections/index.ts';
import {
  ActionNotSupportedError,
  type ActionCall,
  Connector,
  type DetectedEvent,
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
  openedIssues,
  repositoryOf,
} from '@/connectors/github/services/helpers/github.helper.ts';

const repositoryParameter = {
  type: 'string',
  description: 'Repository, written owner/name.',
} as const;

/** GitHub: watches the issues of a repository and comments them for the owner of a workflow. */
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
        parameters: {
          type: 'object',
          properties: { repository: repositoryParameter },
          required: ['repository'],
          additionalProperties: false,
        },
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
    ],
  };

  async detect({
    action,
    parameters,
    userId,
  }: ActionCall): Promise<DetectedEvent[]> {
    if (action !== GithubAction.issueOpened) {
      throw new ActionNotSupportedError(GITHUB_SERVICE_ID, action);
    }
    const repository = this.repository(parameters.repository);
    return this.attempt(async () => {
      const token = await this.token(userId);
      return openedIssues(await this.client.listIssues(token, repository));
    });
  }

  async react({
    reaction,
    parameters,
    userId,
  }: ReactionCall): Promise<PublishedValues> {
    if (reaction !== GithubReaction.comment) {
      throw new ReactionNotSupportedError(GITHUB_SERVICE_ID, reaction);
    }
    const repository = this.repository(parameters.repository);
    return this.attempt(async () => {
      const comment = await this.client.createComment(
        await this.token(userId),
        repository,
        Number(parameters.issue),
        String(parameters.text),
      );
      return { url: comment.html_url };
    });
  }

  private repository(value: unknown): Repository {
    const repository = repositoryOf(value);
    if (!repository) {
      throw new RunError(GITHUB_RUN_ERRORS.invalidRepository);
    }
    return repository;
  }

  private token(userId: string): Promise<string> {
    return this.connections.accessToken(userId, GITHUB_SERVICE_ID);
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
