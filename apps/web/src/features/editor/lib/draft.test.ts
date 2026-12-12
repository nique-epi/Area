import { describe, expect, test } from 'vitest';
import {
  addCondition,
  addStep,
  chooseNode,
  compareWith,
  type Draft,
  definitionFrom,
  draftFrom,
  fitsParameter,
  moveStep,
  newDraft,
  operatorsFor,
  removeCondition,
  removeStep,
  setParameter,
  valuesBeforeCondition,
} from '@/features/editor/lib/draft';
import type {
  LibraryCreateBodyDefinition,
  LibraryCreateBodyDefinitionNodesItem,
} from '@/lib/api-client';
import { SERVICES } from '@/test/catalogue';

function message(
  id: string,
  next: string | null,
  parameters: Record<string, string | number | boolean> = { text: id },
): LibraryCreateBodyDefinitionNodesItem {
  return {
    id,
    type: 'reaction',
    service: 'discord',
    reaction: 'send_message',
    parameters,
    next,
  };
}

function trigger(next: string | null): LibraryCreateBodyDefinitionNodesItem {
  return {
    id: 'start',
    type: 'trigger',
    service: 'github',
    action: 'issue_opened',
    parameters: { repository: 'nique-epi/Area' },
    next,
  };
}

const BRANCHED = {
  nodes: [
    trigger('log'),
    message('log', 'urgent'),
    {
      id: 'urgent',
      type: 'condition',
      reference: { node: 'start', key: 'number' },
      operator: 'greater_than',
      value: 42,
      then: 'alert',
      else: 'archive',
    },
    message('alert', 'again', {
      text: 'Issue {{ start.title }}\nSee it',
      mood: 'urgent',
      repeat: 3,
      silent: false,
    }),
    message('again', null),
    message('archive', null),
  ],
} satisfies LibraryCreateBodyDefinition;

function opened(definition: LibraryCreateBodyDefinition): Draft {
  const draft = draftFrom(definition);
  if (!draft) throw new Error('unreadable definition');
  return draft;
}

function idsOf({ steps }: Draft) {
  return [steps.before, steps.yes, steps.no].map((list) =>
    list.map(({ id }) => id),
  );
}

describe('a saved definition', () => {
  test.each([
    [
      'a chain',
      { nodes: [trigger('a'), message('a', 'b'), message('b', null)] },
    ],
    ['reactions around a condition with two branches', BRANCHED],
    [
      'a condition with an empty branch',
      {
        nodes: BRANCHED.nodes
          .slice(0, 5)
          .map((node) => ('else' in node ? { ...node, else: null } : node)),
      },
    ],
    [
      'values whose type is not the declared one',
      {
        nodes: [
          trigger('a'),
          message('a', null, {
            text: 5,
            mood: '',
            repeat: '3',
            silent: 'true',
          }),
        ],
      },
    ],
    [
      'a number parameter fed by a reference',
      {
        nodes: [
          trigger('a'),
          message('a', null, { text: 'x', repeat: '{{ start.number }}' }),
        ],
      },
    ],
  ])('is written back unchanged: %s', (_case, definition) => {
    expect(definitionFrom(opened(definition), SERVICES)).toEqual(definition);
  });

  test('is read whatever the order of its nodes', () => {
    const shuffled = { nodes: BRANCHED.nodes.toReversed() };

    expect(idsOf(opened(shuffled))).toEqual([
      ['log'],
      ['alert', 'again'],
      ['archive'],
    ]);
  });

  test.each([
    ['without nodes', { trigger: null, reactions: [] }],
    ['with no trigger', { nodes: [] }],
    ['with two triggers', { nodes: [trigger(null), trigger(null)] }],
    [
      'with a node that nothing leads to',
      { nodes: [trigger('a'), message('a', null), message('b', null)] },
    ],
    [
      'with a loop',
      { nodes: [trigger('a'), message('a', 'b'), message('b', 'a')] },
    ],
  ])('is unreadable %s', (_case, definition) => {
    expect(draftFrom(definition)).toBeNull();
  });

  test('keeps the parameters of a service missing from the catalogue', () => {
    expect(definitionFrom(opened(BRANCHED), []).nodes[0]).toEqual(
      trigger('log'),
    );
  });
});

describe('moving a reaction', () => {
  test.each([
    [
      'down in its list',
      'alert',
      1,
      [['log'], ['again', 'alert'], ['archive']],
    ],
    ['up in its list', 'again', -1, [['log'], ['again', 'alert'], ['archive']]],
    [
      'down past the condition',
      'log',
      1,
      [[], ['log', 'alert', 'again'], ['archive']],
    ],
    [
      'up before the condition',
      'alert',
      -1,
      [['log', 'alert'], ['again'], ['archive']],
    ],
    [
      'down to the other branch',
      'again',
      1,
      [['log'], ['alert'], ['again', 'archive']],
    ],
    [
      'up to the other branch',
      'archive',
      -1,
      [['log'], ['alert', 'again', 'archive'], []],
    ],
  ] as const)('%s', (_case, id, offset, expected) => {
    expect(idsOf(moveStep(opened(BRANCHED), id, offset))).toEqual(expected);
  });

  test.each([
    ['first', 'log', -1],
    ['last', 'archive', 1],
  ] as const)('leaves the %s reaction in place', (_case, id, offset) => {
    const draft = opened(BRANCHED);

    expect(moveStep(draft, id, offset)).toBe(draft);
  });

  test('never moves a reaction to a branch that is not shown', () => {
    const draft = addStep(newDraft(), 'before');

    expect(moveStep(draft, 'node_3', 1)).toBe(draft);
  });
});

describe('editing a draft', () => {
  test('leaves out an optional parameter once its field is emptied', () => {
    const draft = opened(BRANCHED);
    const [alert] = draft.steps.yes;
    const emptied = setParameter(draft, alert, 'repeat', '');
    const node = definitionFrom(emptied, SERVICES).nodes[3];

    expect('parameters' in node && Object.keys(node.parameters)).toEqual([
      'text',
      'mood',
      'silent',
    ]);
  });

  test('never reuses the id of another step', () => {
    const draft = removeStep(addStep(newDraft(), 'before'), 'node_2');

    expect(idsOf(addStep(draft, 'before'))[0]).toEqual(['node_3', 'node_4']);
  });

  test('never gives the id of a removed step again', () => {
    const draft = removeStep(addStep(newDraft(), 'before'), 'node_3');

    expect(idsOf(addStep(draft, 'before'))[0]).toEqual(['node_2', 'node_4']);
  });

  test('numbers a new step after the saved ones', () => {
    const saved = { nodes: [trigger('node_7'), message('node_7', null)] };

    expect(idsOf(addStep(opened(saved), 'before'))[0]).toEqual([
      'node_7',
      'node_8',
    ]);
  });

  test.each(['  ', 'Infinity'])('sends the text %j as it is', (text) => {
    const draft = opened(BRANCHED);
    const changed = setParameter(draft, draft.steps.yes[0], 'repeat', text);

    expect(definitionFrom(changed, SERVICES).nodes[3]).toMatchObject({
      parameters: { repeat: text },
    });
  });

  test('puts the reactions in the first branch when a condition is added', () => {
    expect(idsOf(addCondition(newDraft()))).toEqual([[], ['node_2'], []]);
  });

  test('keeps every reaction when the condition is removed', () => {
    const draft = removeCondition(opened(BRANCHED));

    expect(draft.condition).toBeNull();
    expect(idsOf(draft)).toEqual([
      ['log', 'alert', 'again', 'archive'],
      [],
      [],
    ]);
  });

  test('offers the condition what the steps before it publish', () => {
    const values = valuesBeforeCondition(opened(BRANCHED), SERVICES);

    expect(values.map(({ source, key }) => `${source.id}.${key}`)).toEqual([
      'start.title',
      'start.number',
      'start.locked',
      'log.message_id',
    ]);
  });

  test('starts the comparison over when another value is compared', () => {
    const draft = opened(BRANCHED);
    const title = valuesBeforeCondition(draft, SERVICES)[0];

    expect(compareWith(draft, title).condition).toMatchObject({
      source: 'start',
      key: 'title',
      operator: 'contains',
      value: '',
    });
  });

  test('forgets the compared value when its step changes or goes away', () => {
    const draft = opened(BRANCHED);
    const { trigger: start } = draft;
    const compared = { source: '', key: '', value: '' };

    expect(
      chooseNode(draft, start, 'github', 'closed').condition,
    ).toMatchObject(compared);
    expect(
      removeStep(
        compareWith(draft, valuesBeforeCondition(draft, SERVICES)[3]),
        'log',
      ).condition,
    ).toMatchObject(compared);
  });
});

test.each([
  ['string', ['contains', 'equals', 'not_equals', 'starts_with', 'ends_with']],
  [
    'number',
    [
      'equals',
      'not_equals',
      'greater_than',
      'greater_than_or_equal',
      'less_than',
      'less_than_or_equal',
    ],
  ],
  ['boolean', ['equals', 'not_equals']],
] as const)('offers the operators that compare a %s', (type, operators) => {
  expect(operatorsFor(type)).toEqual(operators);
});

test.each([
  ['a reference', 'repeat', '{{ start.number }}', false],
  ['a number', 'repeat', '3', true],
  ['an unknown choice', 'mood', 'furious', false],
  ['a known choice', 'mood', 'calm', true],
  ['a reference', 'silent', '{{ start.locked }}', false],
  ['a boolean', 'silent', 'false', true],
  ['a reference', 'text', '{{ start.title }}', true],
  ['nothing', 'repeat', '', true],
])('says whether %s fits the control of %s', (_case, name, text, fits) => {
  const { properties } = SERVICES[1].reactions[0].parameters;

  expect(fitsParameter(text, properties[name])).toBe(fits);
});
