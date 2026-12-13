import { GITHUB_RUN_ERRORS } from '@/connectors/github/constants/github.constants.ts';
import type { GithubIssue } from '@/connectors/github/models/github.model.ts';
import {
  githubFailure,
  openedIssues,
  repositoryOf,
} from '@/connectors/github/services/helpers/github.helper.ts';

const issue = (fields: Partial<GithubIssue> = {}): GithubIssue => ({
  id: 1_001,
  number: 7,
  title: 'Login fails',
  body: 'Steps to reproduce',
  html_url: 'https://github.com/area/app/issues/7',
  user: { login: 'octocat' },
  labels: [{ name: 'bug' }, 'urgent'],
  ...fields,
});

describe('repositoryOf', () => {
  it.each([
    ['nique-epi/Area', { owner: 'nique-epi', name: 'Area' }],
    ['octo.cat/hello_world.js', { owner: 'octo.cat', name: 'hello_world.js' }],
  ])('reads %s', (value, expected) => {
    expect(repositoryOf(value)).toEqual(expected);
  });

  it.each([
    ['an owner alone', 'nique-epi'],
    ['three segments', 'nique-epi/Area/issues'],
    ['a space', 'nique epi/Area'],
    ['an empty name', 'nique-epi/'],
    ['an empty text', ''],
    ['an owner that climbs a folder', '../user'],
    ['a name that climbs a folder', 'octo/..'],
    ['a dot for a name', 'octo/.'],
    ['a number', 42],
  ])('refuses %s', (_label, value) => {
    expect(repositoryOf(value)).toBeNull();
  });
});

describe('githubFailure', () => {
  it.each([
    [401, GITHUB_RUN_ERRORS.unauthorized],
    [403, GITHUB_RUN_ERRORS.forbidden],
    [404, GITHUB_RUN_ERRORS.notFound],
    [410, GITHUB_RUN_ERRORS.gone],
    [422, GITHUB_RUN_ERRORS.unprocessable],
    [429, GITHUB_RUN_ERRORS.forbidden],
    [500, GITHUB_RUN_ERRORS.unavailable],
    [503, GITHUB_RUN_ERRORS.unavailable],
  ])('explains a %i', (status, message) => {
    expect(githubFailure(status)).toBe(message);
  });
});

describe('openedIssues', () => {
  it('publishes what the issue holds, identified by its GitHub id', () => {
    expect(openedIssues([issue()])).toEqual([
      {
        externalId: '1001',
        published: {
          number: 7,
          title: 'Login fails',
          body: 'Steps to reproduce',
          url: 'https://github.com/area/app/issues/7',
          author: 'octocat',
          labels: 'bug, urgent',
        },
      },
    ]);
  });

  it('leaves out the pull requests GitHub lists among the issues', () => {
    expect(
      openedIssues([issue({ id: 1, pull_request: {} }), issue({ id: 2 })]).map(
        ({ externalId }) => externalId,
      ),
    ).toEqual(['2']);
  });

  it('publishes empty texts for an issue without text, author or label', () => {
    expect(
      openedIssues([issue({ body: null, user: null, labels: [{}, ''] })])[0]
        .published,
    ).toMatchObject({ body: '', author: '', labels: '' });
  });
});
