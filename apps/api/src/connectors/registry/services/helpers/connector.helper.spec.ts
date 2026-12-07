import type {
  NodeDefinition,
  ParameterSchema,
  ServiceDefinition,
} from '@/connectors/registry/models/connector.model.ts';
import {
  ClockConnector,
  EchoConnector,
} from '@/connectors/registry/specs/fake-connectors.module.ts';
import { catalogueProblems } from '@/connectors/registry/services/helpers/connector.helper.ts';

const parameters = (
  properties: ParameterSchema['properties'],
  required: string[],
): ParameterSchema => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});

const node = (
  id: string,
  overrides: Partial<NodeDefinition> = {},
): NodeDefinition => ({
  id,
  name: id,
  description: `${id} node`,
  parameters: parameters({}, []),
  publishes: [],
  ...overrides,
});

const service = (
  id: string,
  overrides: Partial<ServiceDefinition> = {},
): ServiceDefinition => ({
  id,
  name: id,
  description: `${id} service`,
  actions: [],
  reactions: [],
  ...overrides,
});

describe('catalogueProblems', () => {
  it('finds nothing when there is no service', () => {
    expect(catalogueProblems([])).toEqual([]);
  });

  it('finds nothing in consistent services', () => {
    expect(
      catalogueProblems([
        new EchoConnector().definition,
        new ClockConnector().definition,
      ]),
    ).toEqual([]);
  });

  it('reports two services with the same id', () => {
    expect(catalogueProblems([service('github'), service('github')])).toEqual([
      'two connectors use the id "github"',
    ]);
  });

  it('reports an id once however many services share it', () => {
    expect(
      catalogueProblems([
        service('github'),
        service('github'),
        service('github'),
      ]),
    ).toEqual(['two connectors use the id "github"']);
  });

  it('reports an action and a reaction with the same id', () => {
    const github = service('github', {
      actions: [node('issue')],
      reactions: [node('issue')],
    });
    expect(catalogueProblems([github])).toEqual([
      'github declares "issue" twice',
    ]);
  });

  it('reports a required parameter that is not declared', () => {
    const github = service('github', {
      actions: [
        node('issue_opened', { parameters: parameters({}, ['repository']) }),
      ],
    });
    expect(catalogueProblems([github])).toEqual([
      'github.issue_opened requires the undeclared parameter "repository"',
    ]);
  });

  it('reports a key published twice by the same node', () => {
    const github = service('github', {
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
    const github = service('github', { actions: [node('new_message')] });
    const discord = service('discord', { actions: [node('new_message')] });
    expect(catalogueProblems([github, discord])).toEqual([]);
  });
});
