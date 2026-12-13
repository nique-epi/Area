import { Injectable } from '@nestjs/common';
import {
  GITHUB_API_URL,
  GITHUB_API_VERSION,
  GITHUB_MEDIA_TYPE,
  GITHUB_TIMEOUT_MS,
  GITHUB_USER_AGENT,
  ISSUE_PAGE_SIZE,
} from '@/connectors/github/constants/github.constants.ts';
import type {
  GithubComment,
  GithubIssue,
  Repository,
} from '@/connectors/github/models/github.model.ts';

/** Error thrown when the GitHub REST API answers a request with a failure status. */
export class GithubApiError extends Error {
  override readonly name = 'GithubApiError';

  constructor(readonly status: number) {
    super(`GitHub answered ${status}`);
  }
}

const repositoryPath = ({ owner, name }: Repository) =>
  `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;

/** Calls the GitHub REST API with the token of a user. */
@Injectable()
export class GithubClient {
  listIssues(token: string, repository: Repository): Promise<GithubIssue[]> {
    const query = new URLSearchParams({
      state: 'all',
      sort: 'created',
      direction: 'desc',
      per_page: String(ISSUE_PAGE_SIZE),
    });
    return this.request(token, `${repositoryPath(repository)}/issues?${query}`);
  }

  createComment(
    token: string,
    repository: Repository,
    issue: number,
    body: string,
  ): Promise<GithubComment> {
    return this.request(
      token,
      `${repositoryPath(repository)}/issues/${issue}/comments`,
      { method: 'POST', body: JSON.stringify({ body }) },
    );
  }

  private async request<T>(
    token: string,
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const response = await fetch(`${GITHUB_API_URL}${path}`, {
      ...init,
      headers: {
        accept: GITHUB_MEDIA_TYPE,
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        'user-agent': GITHUB_USER_AGENT,
        'x-github-api-version': GITHUB_API_VERSION,
      },
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new GithubApiError(response.status);
    }
    return (await response.json()) as T;
  }
}
