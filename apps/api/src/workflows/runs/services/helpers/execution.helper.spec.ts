import type {
  ParameterSchema,
  PublishedValues,
} from '@/connectors/registry/index.ts';
import {
  ConditionTypeError,
  MissingValueError,
} from '@/workflows/definitions/index.ts';
import {
  checkedParameters,
  failureOf,
  NodeFailedError,
  ParameterTypeError,
  type Reaction,
  runNodes,
} from '@/workflows/runs/services/helpers/execution.helper.ts';
import { urgentIssue } from '@/workflows/runs/specs/issue-definition.fixture.ts';

type Call = { node: string; parameters: PublishedValues };

function recorder(published: Record<string, PublishedValues> = {}) {
  const calls: Call[] = [];
  const react: Reaction = (node, parameters) => {
    calls.push({ node: node.id, parameters });
    return Promise.resolve(published[node.id] ?? {});
  };
  return { calls, react };
}

const failingOn =
  (nodeId: string, error: Error, calls: Call[]): Reaction =>
  (node, parameters) => {
    calls.push({ node: node.id, parameters });
    return node.id === nodeId ? Promise.reject(error) : Promise.resolve({});
  };

const failureFrom = (run: Promise<void>) =>
  run.then(
    () => undefined,
    (error: unknown) => error,
  );

describe('runNodes', () => {
  it('carries out the reactions of the chosen branch in the order the nodes name each other', async () => {
    const { calls, react } = recorder({ alert: { message: 'm-7' } });

    await runNodes(
      urgentIssue,
      { title: 'URGENT: database down', number: 42 },
      react,
    );

    expect(calls).toEqual([
      {
        node: 'alert',
        parameters: {
          channel: 'alerts',
          text: 'Issue URGENT: database down',
        },
      },
      {
        node: 'comment',
        parameters: { issue: 42, text: 'Alert sent as m-7' },
      },
    ]);
  });

  it('carries out only the other branch when the condition does not hold', async () => {
    const { calls, react } = recorder();

    await runNodes(urgentIssue, { title: 'Fix a typo', number: 7 }, react);

    expect(calls).toEqual([
      { node: 'label', parameters: { issue: 7, text: 'Not urgent' } },
    ]);
  });

  it('follows the order of the links, not the order of the list', async () => {
    const { calls, react } = recorder({ alert: { message: 'm-7' } });

    await runNodes(
      { nodes: urgentIssue.nodes.toReversed() },
      { title: 'urgent', number: 1 },
      react,
    );

    expect(calls.map(({ node }) => node)).toEqual(['alert', 'comment']);
  });

  it('stops at an empty branch without carrying out any reaction', async () => {
    const { calls, react } = recorder();
    const nodes = urgentIssue.nodes.map((node) =>
      node.type === 'condition' ? { ...node, else: null } : node,
    );

    await runNodes({ nodes }, { title: 'Fix a typo', number: 7 }, react);

    expect(calls).toEqual([]);
  });

  it('stops on the reaction that fails and names its node', async () => {
    const calls: Call[] = [];
    const refused = new Error('the channel refused the message');

    const failure = await failureFrom(
      runNodes(
        urgentIssue,
        { title: 'urgent', number: 42 },
        failingOn('alert', refused, calls),
      ),
    );

    expect(failure).toBeInstanceOf(NodeFailedError);
    expect(failure).toMatchObject({
      nodeId: 'alert',
      message: 'the channel refused the message',
      cause: refused,
    });
    expect(calls.map(({ node }) => node)).toEqual(['alert']);
  });

  it('stops on the reaction whose parameters name a value the run lacks', async () => {
    const { calls, react } = recorder();

    const failure = await failureFrom(
      runNodes(urgentIssue, { title: 'urgent', number: 42 }, react),
    );

    expect(failure).toMatchObject({ nodeId: 'comment' });
    expect((failure as NodeFailedError).cause).toBeInstanceOf(
      MissingValueError,
    );
    expect(calls.map(({ node }) => node)).toEqual(['alert']);
  });

  it.each([
    [
      'a value of the wrong type',
      { title: 12, number: 42 },
      ConditionTypeError,
    ],
    ['a missing value', { number: 42 }, MissingValueError],
  ])(
    'stops on the condition that meets %s, before any reaction',
    async (_, trigger: PublishedValues, expected) => {
      const { calls, react } = recorder();

      const failure = await failureFrom(runNodes(urgentIssue, trigger, react));

      expect(failure).toMatchObject({ nodeId: 'urgent' });
      expect((failure as NodeFailedError).cause).toBeInstanceOf(expected);
      expect(calls).toEqual([]);
    },
  );
});

describe('checkedParameters', () => {
  const schema: ParameterSchema = {
    type: 'object',
    properties: {
      issue: { type: 'integer', description: 'Issue number.' },
      text: { type: 'string', description: 'Text of the comment.' },
      pinned: { type: 'boolean', description: 'Pin the comment.' },
    },
    required: ['issue', 'text'],
    additionalProperties: false,
  };

  it('gives back parameters whose values have the declared types', () => {
    const parameters = { issue: 42, text: 'Seen', pinned: false };

    expect(checkedParameters(parameters, schema)).toBe(parameters);
  });

  it.each([
    [{ issue: '42', text: 'Seen' }, 'issue', 'integer', 'string'],
    [{ issue: 4.5, text: 'Seen' }, 'issue', 'integer', 'number'],
    [{ issue: 42, text: 7 }, 'text', 'string', 'number'],
    [{ issue: 42, text: 'Seen', pinned: 'yes' }, 'pinned', 'boolean', 'string'],
  ])('refuses %j', (parameters: PublishedValues, name, declared, actual) => {
    expect(() => checkedParameters(parameters, schema)).toThrow(
      new ParameterTypeError(name, declared, actual),
    );
  });
});

describe('failureOf', () => {
  it('names the node and the message of a node that failed', () => {
    expect(
      failureOf(new NodeFailedError('alert', new Error('refused'))),
    ).toEqual({ failedNodeId: 'alert', error: 'refused' });
  });

  it('names no node for an error that no node raised', () => {
    expect(failureOf(new Error('the workflow definition is invalid'))).toEqual({
      failedNodeId: null,
      error: 'the workflow definition is invalid',
    });
  });
});
