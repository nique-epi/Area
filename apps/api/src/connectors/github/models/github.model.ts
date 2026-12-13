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
  pull_request?: object;
};

/** A comment as GitHub answers its creation. */
export type GithubComment = {
  id: number;
  html_url: string;
};
