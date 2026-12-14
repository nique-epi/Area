import { HttpStatus } from '@nestjs/common';
export const GITHUB_SERVICE_ID = 'github';

export const GITHUB_API_URL = 'https://api.github.com';

export const GITHUB_API_VERSION = '2022-11-28';

export const GITHUB_MEDIA_TYPE = 'application/vnd.github+json';

export const GITHUB_USER_AGENT = 'AREA';

export const GITHUB_TIMEOUT_MS = 10_000;

export const ISSUE_PAGE_SIZE = 30;

export const PULL_REQUEST_PAGE_SIZE = 30;

export const LABEL_SEPARATOR = ', ';

export const REPOSITORY_PATTERN = /^([\w.-]+)\/([\w.-]+)$/;
export const DOT_SEGMENTS: ReadonlySet<string> = new Set(['.', '..']);

export const GithubAction = {
  issueOpened: 'issue_opened',
  pullRequestMerged: 'pull_request_merged',
} as const;

export const GithubReaction = {
  comment: 'comment',
  createIssue: 'create_issue',
} as const;

export const GITHUB_RUN_ERRORS = {
  notConnected: 'Connect GitHub in AREA before running this workflow',
  invalidRepository: 'The repository must be written owner/name',
  unauthorized: 'GitHub refused the access AREA holds: reconnect GitHub',
  forbidden:
    'GitHub refused the request: your account lacks access, or the rate limit is reached',
  notFound: 'GitHub found no such repository or issue for your account',
  gone: 'Issues are disabled on this repository',
  unprocessable: 'GitHub refused the content of the request',
  unavailable: 'GitHub did not answer the request',
} as const;

export const GITHUB_FAILURE_BY_STATUS: Record<number, string> = {
  [HttpStatus.UNAUTHORIZED]: GITHUB_RUN_ERRORS.unauthorized,
  [HttpStatus.FORBIDDEN]: GITHUB_RUN_ERRORS.forbidden,
  [HttpStatus.NOT_FOUND]: GITHUB_RUN_ERRORS.notFound,
  [HttpStatus.GONE]: GITHUB_RUN_ERRORS.gone,
  [HttpStatus.UNPROCESSABLE_ENTITY]: GITHUB_RUN_ERRORS.unprocessable,
  [HttpStatus.TOO_MANY_REQUESTS]: GITHUB_RUN_ERRORS.forbidden,
};
