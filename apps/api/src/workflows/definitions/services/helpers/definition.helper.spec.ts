import type {
  NodeDefinition,
  PublishedKey,
  ServiceDefinition,
} from '@/connectors/registry/index.ts';
import type {
  DefinitionProblem,
  WorkflowDefinition,
  WorkflowNode,
} from '@/workflows/definitions/models/workflow-definition.model.ts';
import { requestProblems } from '@/app.validation.ts';
import { definitionProblems } from '@/workflows/definitions/services/helpers/definition.helper.ts';
import { workflowDefinitionSchema } from '@/workflows/definitions/validators/workflow-definition.schema.ts';

const catalogueNode = (
  id: string,
  publishes: PublishedKey[],
  required: string[],
): NodeDefinition => ({
  id,
  name: id,
  description: `${id} node`,
  parameters: {
    type: 'object',
    properties: Object.fromEntries(
      required.map((name) => [name, { type: 'string', description: name }]),
    ),
    required,
    additionalProperties: false,
  },
  publishes,
});

const catalogue: ServiceDefinition[] = [
  {
    id: 'tracker',
    name: 'Tracker',
    description: 'Test issue tracker.',
    actions: [
      catalogueNode(
        'issue_opened',
        [
          { key: 'title', type: 'string', description: 'Title of the issue.' },
          {
            key: 'number',
            type: 'number',
            description: 'Number of the issue.',
          },
        ],
        ['repository'],
      ),
    ],
    reactions: [
      catalogueNode(
        'comment_issue',
        [
          {
            key: 'comment_id',
            type: 'number',
            description: 'Id of the comment.',
          },
        ],
        ['body'],
      ),
    ],
  },
  {
    id: 'chat',
    name: 'Chat',
    description: 'Test chat.',
    actions: [],
    reactions: [
      catalogueNode(
        'send_message',
        [
          {
            key: 'message_id',
            type: 'string',
            description: 'Id of the message.',
          },
        ],
        ['channel', 'text'],
      ),
    ],
  },
];

const trigger: WorkflowNode = {
  id: 'trigger',
  type: 'trigger',
  service: 'tracker',
  action: 'issue_opened',
  parameters: { repository: 'nique-epi/Area' },
  next: 'urgent',
};
const urgent: WorkflowNode = {
  id: 'urgent',
  type: 'condition',
  reference: { node: 'trigger', key: 'title' },
  operator: 'contains',
  value: 'urgent',
  then: 'notify',
  else: null,
};
const notify: WorkflowNode = {
  id: 'notify',
  type: 'reaction',
  service: 'chat',
  reaction: 'send_message',
  parameters: { channel: 'alerts', text: 'Issue {{ trigger.title }}' },
  next: 'comment',
};
const comment: WorkflowNode = {
  id: 'comment',
  type: 'reaction',
  service: 'tracker',
  reaction: 'comment_issue',
  parameters: { body: 'Sent as {{ notify.message_id }}' },
  next: null,
};

const problemsOf = (...nodes: WorkflowNode[]) =>
  definitionProblems(workflowDefinitionSchema.parse({ nodes }), catalogue);

const chain = (reactions: number): WorkflowNode[] => [
  { ...trigger, next: 'step_0' },
  ...Array.from({ length: reactions }, (_, index): WorkflowNode => ({
    ...comment,
    id: `step_${index}`,
    parameters: { body: 'Seen' },
    next: index === reactions - 1 ? null : `step_${index + 1}`,
  })),
];

describe('definitionProblems', () => {
  it.each<[string, WorkflowNode[]]>([
    [
      'a trigger, a condition and a branch of two reactions',
      [trigger, urgent, notify, comment],
    ],
    ['a single reaction and no condition', chain(1)],
    ['six reactions in a row', chain(6)],
    [
      'a condition with a reaction in each branch',
      [
        trigger,
        { ...urgent, else: 'comment' },
        { ...notify, next: null },
        { ...comment, parameters: { body: 'Not urgent' } },
      ],
    ],
    [
      'nodes listed in another order than they run',
      [comment, notify, urgent, trigger],
    ],
  ])('accepts %s', (_, nodes) => {
    expect(problemsOf(...nodes)).toEqual([]);
  });

  it.each<[string, WorkflowNode[], DefinitionProblem[]]>([
    [
      'no trigger',
      [urgent, notify, comment],
      [
        {
          path: 'nodes',
          message: 'a workflow has exactly one trigger, found 0',
        },
      ],
    ],
    [
      'two triggers',
      [
        trigger,
        urgent,
        notify,
        comment,
        { ...trigger, id: 'again', next: null },
      ],
      [
        {
          path: 'nodes',
          message: 'a workflow has exactly one trigger, found 2',
        },
      ],
    ],
    [
      'no reaction',
      [{ ...trigger, next: null }],
      [{ path: 'nodes', message: 'a workflow has at least one reaction' }],
    ],
    [
      'a reference to a later node',
      [
        trigger,
        urgent,
        {
          ...notify,
          parameters: { channel: 'alerts', text: '{{ comment.comment_id }}' },
        },
        comment,
      ],
      [
        {
          path: 'nodes.2.parameters.text',
          message: '"comment" is not an earlier node',
        },
      ],
    ],
    [
      'a reference in the trigger',
      [
        { ...trigger, parameters: { repository: '{{ notify.message_id }}' } },
        urgent,
        notify,
        comment,
      ],
      [
        {
          path: 'nodes.0.parameters.repository',
          message: '"notify" is not an earlier node',
        },
      ],
    ],
    [
      'a reference to a key the node does not publish',
      [
        trigger,
        urgent,
        {
          ...notify,
          parameters: { channel: 'alerts', text: '{{ trigger.author }}' },
        },
        comment,
      ],
      [
        {
          path: 'nodes.2.parameters.text',
          message: '"trigger" does not publish "author"',
        },
      ],
    ],
    [
      'a reference to the other branch',
      [
        trigger,
        { ...urgent, else: 'other' },
        notify,
        comment,
        { ...comment, id: 'other' },
      ],
      [
        {
          path: 'nodes.4.parameters.body',
          message: '"notify" is not an earlier node',
        },
      ],
    ],
    [
      'a reference to the condition',
      [
        trigger,
        urgent,
        {
          ...notify,
          parameters: { channel: 'alerts', text: '{{ urgent.result }}' },
        },
        comment,
      ],
      [
        {
          path: 'nodes.2.parameters.text',
          message: '"urgent" is a condition and publishes no value',
        },
      ],
    ],
    [
      'braces that hold no node.key',
      [
        trigger,
        urgent,
        { ...notify, parameters: { channel: 'alerts', text: '{{ trigger }}' } },
        comment,
      ],
      [
        {
          path: 'nodes.2.parameters.text',
          message:
            '{{ trigger }} is not a reference of the form {{ node.key }}',
        },
      ],
    ],
    [
      'two conditions',
      [
        trigger,
        urgent,
        notify,
        { ...comment, next: 'again' },
        { ...urgent, id: 'again', then: null, else: 'last' },
        { ...comment, id: 'last' },
      ],
      [
        {
          path: 'nodes',
          message: 'a workflow has at most one condition, found 2',
        },
      ],
    ],
    [
      'branches that merge',
      [trigger, { ...urgent, else: 'comment' }, notify, comment],
      [
        {
          path: 'nodes.3',
          message: '2 nodes lead to "comment": branches do not merge',
        },
      ],
    ],
    [
      'two branches on the same node',
      [trigger, { ...urgent, else: 'notify' }, notify, comment],
      [
        {
          path: 'nodes.2',
          message: '2 nodes lead to "notify": branches do not merge',
        },
      ],
    ],
    [
      'a loop',
      [trigger, urgent, notify, { ...comment, next: 'notify' }],
      [
        {
          path: 'nodes.2',
          message: '2 nodes lead to "notify": branches do not merge',
        },
      ],
    ],
    [
      'a node that leads back to the trigger',
      [trigger, urgent, notify, { ...comment, next: 'trigger' }],
      [{ path: 'nodes.0', message: 'no node leads back to the trigger' }],
    ],
    [
      'a node nothing leads to',
      [trigger, urgent, notify, comment, { ...comment, id: 'alone' }],
      [
        {
          path: 'nodes.4',
          message: '"alone" is not reachable from the trigger',
        },
      ],
    ],
    [
      'a successor that does not exist',
      [trigger, urgent, notify, { ...comment, next: 'ghost' }],
      [
        {
          path: 'nodes.3.next',
          message: '"ghost" is not a node of this workflow',
        },
      ],
    ],
    [
      'a condition with two empty branches',
      [
        { ...trigger, next: 'comment' },
        { ...comment, parameters: { body: 'Seen' }, next: 'urgent' },
        { ...urgent, then: null },
      ],
      [
        {
          path: 'nodes.2',
          message: 'a condition needs at least one branch with a reaction',
        },
      ],
    ],
    [
      'an unknown service',
      [{ ...trigger, service: 'forge' }, urgent, notify, comment],
      [
        {
          path: 'nodes.0.service',
          message: 'no service "forge" in the catalogue',
        },
        {
          path: 'nodes.1.reference',
          message: '"trigger" is not in the catalogue',
        },
        {
          path: 'nodes.2.parameters.text',
          message: '"trigger" is not in the catalogue',
        },
      ],
    ],
    [
      'a reaction used as a trigger',
      [
        { ...trigger, action: 'comment_issue', next: 'comment' },
        { ...comment, parameters: { body: 'Seen' } },
      ],
      [
        {
          path: 'nodes.0.action',
          message: 'the service "tracker" has no action "comment_issue"',
        },
      ],
    ],
    [
      'an unknown reaction',
      [
        { ...trigger, next: 'comment' },
        { ...comment, reaction: 'close_issue', parameters: { body: 'Seen' } },
      ],
      [
        {
          path: 'nodes.1.reaction',
          message: 'the service "tracker" has no reaction "close_issue"',
        },
      ],
    ],
    [
      'a parameter the node does not declare',
      chain(1).map((node, index) =>
        index === 1 && node.type === 'reaction'
          ? { ...node, parameters: { body: 'Seen', colour: 'red' } }
          : node,
      ),
      [
        {
          path: 'nodes.1.parameters.colour',
          message: '"comment_issue" has no parameter "colour"',
        },
      ],
    ],
    [
      'a parameter named like a built-in property',
      chain(1).map((node, index) =>
        index === 1 && node.type === 'reaction'
          ? { ...node, parameters: { body: 'Seen', constructor: 'x' } }
          : node,
      ),
      [
        {
          path: 'nodes.1.parameters.constructor',
          message: '"comment_issue" has no parameter "constructor"',
        },
      ],
    ],
    [
      'braces that hold code over several lines',
      chain(1).map((node, index) =>
        index === 1 && node.type === 'reaction'
          ? { ...node, parameters: { body: '{{\nprocess.exit(1)\n}}' } }
          : node,
      ),
      [
        {
          path: 'nodes.1.parameters.body',
          message:
            '{{\nprocess.exit(1)\n}} is not a reference of the form {{ node.key }}',
        },
      ],
    ],
    [
      'a missing required parameter',
      chain(1).map((node, index) =>
        index === 1 && node.type === 'reaction'
          ? { ...node, parameters: {} }
          : node,
      ),
      [
        {
          path: 'nodes.1.parameters',
          message: '"comment_issue" requires the parameter "body"',
        },
      ],
    ],
    [
      'an operator that does not fit the type of the key',
      [trigger, { ...urgent, operator: 'greater_than' }, notify, comment],
      [
        {
          path: 'nodes.1.operator',
          message:
            '"greater_than" does not apply to "title", which is a string',
        },
      ],
    ],
    [
      'a value of another type than the key',
      [trigger, { ...urgent, value: 3 }, notify, comment],
      [
        {
          path: 'nodes.1.value',
          message: '"title" is a string, the value must be one too',
        },
      ],
    ],
    [
      'a condition on a key that is not published',
      [
        trigger,
        {
          ...urgent,
          reference: { node: 'trigger', key: 'author' },
        },
        notify,
        comment,
      ],
      [
        {
          path: 'nodes.1.reference',
          message: '"trigger" does not publish "author"',
        },
      ],
    ],
  ])('refuses %s', (_, nodes, problems) => {
    expect(problemsOf(...nodes)).toEqual(problems);
  });

  it('reports a repeated id on the second node that uses it', () => {
    const problems = problemsOf(trigger, urgent, notify, {
      ...comment,
      id: 'notify',
    });
    expect(problems).toContainEqual({
      path: 'nodes.3.id',
      message: 'the id "notify" is already used',
    });
  });
});

describe('workflowDefinitionSchema', () => {
  const issuesOf = (input: unknown) =>
    requestProblems(
      workflowDefinitionSchema.safeParse(input).error?.issues ?? [],
    ).map(({ path }) => path);
  const definition = (...nodes: unknown[]): unknown => ({ nodes });

  it('accepts the shape of a valid definition', () => {
    const parsed: WorkflowDefinition = workflowDefinitionSchema.parse(
      definition(trigger, urgent, notify, comment),
    );
    expect(parsed.nodes).toHaveLength(4);
  });

  it.each<[string, unknown, string[]]>([
    ['something that is not an object', 'nope', ['']],
    ['an empty list of nodes', definition(), ['nodes']],
    [
      'a key the shape does not know',
      definition({ ...trigger, extra: 1 }),
      ['nodes.0'],
    ],
    [
      'an operator outside the list',
      definition(trigger, { ...urgent, operator: 'matches' }),
      ['nodes.1.operator'],
    ],
    [
      'a node type outside the list',
      definition({ ...trigger, type: 'loop' }),
      ['nodes.0.type'],
    ],
    [
      'an id that is not an identifier',
      definition({ ...trigger, id: 'my trigger' }),
      ['nodes.0.id'],
    ],
    [
      'a parameter that holds a list',
      definition({ ...trigger, parameters: { repository: ['a'] } }),
      ['nodes.0.parameters.repository'],
    ],
    [
      'a condition without its else branch',
      definition(trigger, { ...urgent, else: undefined }),
      ['nodes.1.else'],
    ],
    ['more than 50 nodes', definition(...chain(50)), ['nodes']],
    [
      'a text parameter longer than 4000 characters',
      definition({ ...trigger, parameters: { repository: 'r'.repeat(4001) } }),
      ['nodes.0.parameters.repository'],
    ],
    [
      'a condition value longer than 4000 characters',
      definition(trigger, { ...urgent, value: 'v'.repeat(4001) }),
      ['nodes.1.value'],
    ],
  ])('refuses %s', (_, input, paths) => {
    expect(issuesOf(input)).toEqual(paths);
  });

  it('accepts 50 nodes and texts of 4000 characters', () => {
    const nodes = chain(49).map((node) =>
      node.type === 'reaction'
        ? { ...node, parameters: { body: 'b'.repeat(4000) } }
        : node,
    );
    expect(issuesOf(definition(...nodes))).toEqual([]);
    expect(
      issuesOf(definition(trigger, { ...urgent, value: 'v'.repeat(4000) })),
    ).toEqual([]);
  });
});
