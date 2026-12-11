import {
  CONDITION_OPERATORS,
  type ConditionOperator,
} from '@/workflows/definitions/constants/definitions.constants.ts';
import type {
  ConditionNode,
  PublishedValue,
} from '@/workflows/definitions/models/workflow-definition.model.ts';
import {
  ConditionTypeError,
  conditionHolds,
  successorAfter,
} from '@/workflows/definitions/services/helpers/condition.helper.ts';

const cases: [ConditionOperator, PublishedValue, PublishedValue, boolean][] = [
  ['equals', 'Urgent', 'urgent', true],
  ['equals', 'urgent fix', 'urgent', false],
  ['equals', 3, 3, true],
  ['equals', true, false, false],
  ['not_equals', 'typo', 'urgent', true],
  ['not_equals', 3, 3, false],
  ['contains', 'URGENT: database down', 'urgent', true],
  ['contains', 'Fix a typo', 'urgent', false],
  ['starts_with', 'Urgent: database down', 'urgent', true],
  ['starts_with', 'Not urgent', 'urgent', false],
  ['ends_with', 'This is urgent', 'URGENT', true],
  ['ends_with', 'urgent fix', 'urgent', false],
  ['greater_than', 3, 2, true],
  ['greater_than', 2, 2, false],
  ['greater_than_or_equal', 2, 2, true],
  ['greater_than_or_equal', 1, 2, false],
  ['less_than', 1, 2, true],
  ['less_than', 2, 2, false],
  ['less_than_or_equal', 2, 2, true],
  ['less_than_or_equal', 3, 2, false],
];

describe('conditionHolds', () => {
  it.each(cases)(
    '%s of %j against %j is %j',
    (operator, actual, expected, holds) => {
      expect(conditionHolds(operator, actual, expected)).toBe(holds);
    },
  );

  it('has a case for every operator', () => {
    expect([...new Set(cases.map(([operator]) => operator))]).toEqual([
      ...CONDITION_OPERATORS,
    ]);
  });

  it.each<[ConditionOperator, PublishedValue, PublishedValue]>([
    ['contains', 3, 'urgent'],
    ['contains', 3, 3],
    ['greater_than', 'b', 'a'],
    ['equals', '3', 3],
    ['less_than', true, false],
  ])('refuses %s of %j against %j', (operator, actual, expected) => {
    expect(() => conditionHolds(operator, actual, expected)).toThrow(
      ConditionTypeError,
    );
  });
});

describe('successorAfter', () => {
  const urgent: ConditionNode = {
    id: 'urgent',
    type: 'condition',
    reference: { node: 'trigger', key: 'title' },
    operator: 'contains',
    value: 'urgent',
    then: 'notify',
    else: 'archive',
  };

  it('continues with the first branch when the condition holds', () => {
    expect(successorAfter(urgent, 'Urgent: database down')).toBe('notify');
  });

  it('continues with the second branch when it does not', () => {
    expect(successorAfter(urgent, 'Fix a typo')).toBe('archive');
  });

  it('ends the run when the chosen branch is empty', () => {
    expect(successorAfter({ ...urgent, else: null }, 'Fix a typo')).toBeNull();
  });
});
