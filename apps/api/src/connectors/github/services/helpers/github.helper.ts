import type { DetectedEvent } from '@/connectors/registry/index.ts';
import {
  GITHUB_FAILURE_BY_STATUS,
  GITHUB_RUN_ERRORS,
  DOT_SEGMENTS,
  LABEL_SEPARATOR,
  REPOSITORY_PATTERN,
} from '@/connectors/github/constants/github.constants.ts';
import type {
  GithubIssue,
  GithubPullRequest,
  Repository,
} from '@/connectors/github/models/github.model.ts';

/** Reads an `owner/name` parameter, or gives null when it names no repository. */
export function repositoryOf(value: unknown): Repository | null {
  const match =
    typeof value === 'string' ? REPOSITORY_PATTERN.exec(value) : null;
  if (!match || DOT_SEGMENTS.has(match[1]) || DOT_SEGMENTS.has(match[2])) {
    return null;
  }
  return { owner: match[1], name: match[2] };
}

/** The text shown to the owner of a workflow when GitHub answers a failure status. */
export function githubFailure(status: number): string {
  return GITHUB_FAILURE_BY_STATUS[status] ?? GITHUB_RUN_ERRORS.unavailable;
}

const labelName = (label: GithubIssue['labels'][number]) =>
  typeof label === 'string' ? label : (label.name ?? '');

/** The new issues among what GitHub lists, oldest first, as events that start a run. */
export function openedIssues(listed: GithubIssue[]): DetectedEvent[] {
  return listed
    .filter((issue) => issue.pull_request === undefined)
    .toSorted(
      (first, second) =>
        first.created_at.localeCompare(second.created_at) ||
        first.number - second.number,
    )
    .map((issue) => ({
      externalId: String(issue.id),
      published: {
        number: issue.number,
        title: issue.title,
        body: issue.body ?? '',
        url: issue.html_url,
        author: issue.user?.login ?? '',
        labels: issue.labels
          .map(labelName)
          .filter((name) => name.length > 0)
          .join(LABEL_SEPARATOR),
      },
    }));
}

/** The merged pull requests among the closed ones GitHub lists, in the order they were merged. */
export function mergedPullRequests(
  listed: GithubPullRequest[],
): DetectedEvent[] {
  return listed
    .filter(
      (pull): pull is GithubPullRequest & { merged_at: string } =>
        pull.merged_at !== null,
    )
    .toSorted(
      (first, second) =>
        first.merged_at.localeCompare(second.merged_at) ||
        first.number - second.number,
    )
    .map((pull) => ({
      externalId: String(pull.id),
      published: {
        number: pull.number,
        title: pull.title,
        body: pull.body ?? '',
        url: pull.html_url,
        author: pull.user?.login ?? '',
        base: pull.base.ref,
        head: pull.head.ref,
      },
    }));
}
