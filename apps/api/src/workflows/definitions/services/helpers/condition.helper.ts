import {
  type ConditionOperator,
  OPERAND_TYPES,
} from '@/workflows/definitions/constants/definitions.constants.ts';
import type {
  ConditionNode,
  PublishedValue,
} from '@/workflows/definitions/models/workflow-definition.model.ts';

/** Error thrown when a condition meets a value its operator cannot compare. */
export class ConditionTypeError extends Error {
  override readonly name = 'ConditionTypeError';
}

type Comparison = (actual: PublishedValue, expected: PublishedValue) => boolean;

const text = (value: PublishedValue) => String(value).toLowerCase();

const same: Comparison = (actual, expected) =>
  typeof actual === 'string'
    ? text(actual) === text(expected)
    : actual === expected;

const numbers =
  (compare: (actual: number, expected: number) => boolean): Comparison =>
  (actual, expected) =>
    compare(Number(actual), Number(expected));

const COMPARISONS: Record<ConditionOperator, Comparison> = {
  equals: same,
  not_equals: (actual, expected) => !same(actual, expected),
  contains: (actual, expected) => text(actual).includes(text(expected)),
  starts_with: (actual, expected) => text(actual).startsWith(text(expected)),
  ends_with: (actual, expected) => text(actual).endsWith(text(expected)),
  greater_than: numbers((actual, expected) => actual > expected),
  greater_than_or_equal: numbers((actual, expected) => actual >= expected),
  less_than: numbers((actual, expected) => actual < expected),
  less_than_or_equal: numbers((actual, expected) => actual <= expected),
};

/** Tells whether a published value passes a comparison; text is compared ignoring letter case. */
export function conditionHolds(
  operator: ConditionOperator,
  actual: PublishedValue,
  expected: PublishedValue,
): boolean {
  const type = typeof actual;
  if (
    typeof expected !== type ||
    !OPERAND_TYPES[operator].some((accepted) => accepted === type)
  ) {
    throw new ConditionTypeError(
      `"${operator}" cannot compare a ${type} with a ${typeof expected}`,
    );
  }
  return COMPARISONS[operator](actual, expected);
}

/** Gives the id of the node a run continues with after a condition, or null when its branch is empty. */
export function successorAfter(
  condition: ConditionNode,
  actual: PublishedValue,
): string | null {
  return conditionHolds(condition.operator, actual, condition.value)
    ? condition.then
    : condition.else;
}
