/** A repository named by its owner and its name. */
export type Repository = { owner: string; name: string };

/** An issue as GitHub lists it; a pull request carries the `pull_request` key. */
export type GithubIssue = {
  id: number;
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  user: { login: string } | null;
  labels: (string | { name?: string })[];
  created_at: string;
  pull_request?: object;
};

/** A pull request as GitHub lists it; `merged_at` is null until it is merged. */
export type GithubPullRequest = {
  id: number;
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  user: { login: string } | null;
  merged_at: string | null;
  base: { ref: string };
  head: { ref: string };
};

/** An issue as GitHub answers its creation. */
export type GithubCreatedIssue = {
  number: number;
  html_url: string;
};

/** A comment as GitHub answers its creation. */
export type GithubComment = {
  id: number;
  html_url: string;
};
