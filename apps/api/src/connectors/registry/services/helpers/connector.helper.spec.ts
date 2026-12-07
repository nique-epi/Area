import type {
  NodeDefinition,
  ServiceConnector,
} from '../../models/connector.model.js';
import { catalogueProblems } from './connector.helper.js';

const node = (
  id: string,
  overrides: Partial<NodeDefinition> = {},
): NodeDefinition => ({
  id,
  name: id,
  description: `${id} node`,
  parameters: {
    type: 'object',
    properties: {},
    required: [],
    additionalProperties: false,
  },
  publishes: [],
  ...overrides,
});

const connector = (
  id: string,
  overrides: Partial<ServiceConnector> = {},
): ServiceConnector => ({
  id,
  name: id,
  description: `${id} service`,
  actions: [],
  reactions: [],
  ...overrides,
});

describe('catalogueProblems', () => {
  it('finds nothing when there is no connector', () => {
    expect(catalogueProblems([])).toEqual([]);
  });

  it('finds nothing in consistent connectors', () => {
    const github = connector('github', {
      actions: [
        node('issue_opened', {
          parameters: {
            type: 'object',
            properties: {
              repository: { type: 'string', description: 'owner/name' },
            },
            required: ['repository'],
            additionalProperties: false,
          },
          publishes: [
            { key: 'title', type: 'string', description: 'Issue title' },
            { key: 'number', type: 'number', description: 'Issue number' },
          ],
        }),
      ],
      reactions: [node('create_issue')],
    });
    expect(catalogueProblems([github, connector('discord')])).toEqual([]);
  });

  it('reports two connectors with the same id', () => {
    expect(
      catalogueProblems([connector('github'), connector('github')]),
    ).toEqual(['two connectors use the id "github"']);
  });

  it('reports an id once however many connectors share it', () => {
    expect(
      catalogueProblems([
        connector('github'),
        connector('github'),
        connector('github'),
      ]),
    ).toEqual(['two connectors use the id "github"']);
  });

  it('reports an action and a reaction with the same id', () => {
    const github = connector('github', {
      actions: [node('issue')],
      reactions: [node('issue')],
    });
    expect(catalogueProblems([github])).toEqual([
      'github declares "issue" twice',
    ]);
  });

  it('reports a required parameter that is not declared', () => {
    const github = connector('github', {
      actions: [
        node('issue_opened', {
          parameters: {
            type: 'object',
            properties: {},
            required: ['repository'],
            additionalProperties: false,
          },
        }),
      ],
    });
    expect(catalogueProblems([github])).toEqual([
      'github.issue_opened requires the undeclared parameter "repository"',
    ]);
  });

  it('reports a key published twice by the same node', () => {
    const github = connector('github', {
      actions: [
        node('issue_opened', {
          publishes: [
            { key: 'title', type: 'string', description: 'Issue title' },
            { key: 'title', type: 'string', description: 'Issue title again' },
          ],
        }),
      ],
    });
    expect(catalogueProblems([github])).toEqual([
      'github.issue_opened publishes "title" twice',
    ]);
  });

  it('lets two services use the same node id', () => {
    const github = connector('github', { actions: [node('new_message')] });
    const discord = connector('discord', { actions: [node('new_message')] });
    expect(catalogueProblems([github, discord])).toEqual([]);
  });
});
