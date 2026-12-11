import type { PublishedKey } from '@/connectors/registry/index.ts';

const NODE_ID = '[A-Za-z][A-Za-z0-9_]{0,63}';

/** Shape of a node id, which is also the name a reference uses for that node. */
export const NODE_ID_PATTERN = new RegExp(`^${NODE_ID}$`);

/** Finds every `{{ … }}` of a parameter value. */
export const TEMPLATE_PATTERN = /\{\{(.*?)\}\}/gs;

/** Shape of what a `{{ … }}` must hold: a node id, a dot, a published key. */
export const REFERENCE_PATTERN = new RegExp(
  `^\\s*(${NODE_ID})\\.([A-Za-z0-9_]+)\\s*$`,
);

/** Most nodes a definition may hold. */
export const MAX_NODES = 50;

/** Longest text a parameter or a condition value may hold. */
export const MAX_TEXT_LENGTH = 4000;

/** Every comparison a condition node may use. */
export const CONDITION_OPERATORS = [
  'equals',
  'not_equals',
  'contains',
  'starts_with',
  'ends_with',
  'greater_than',
  'greater_than_or_equal',
  'less_than',
  'less_than_or_equal',
] as const;

/** One of the comparisons a condition node may use. */
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

type OperandTypes = readonly PublishedKey['type'][];

const ANY_TYPE: OperandTypes = ['string', 'number', 'boolean'];
const TEXT_ONLY: OperandTypes = ['string'];
const NUMBER_ONLY: OperandTypes = ['number'];

/** The types of published value each operator compares. */
export const OPERAND_TYPES: Record<ConditionOperator, OperandTypes> = {
  equals: ANY_TYPE,
  not_equals: ANY_TYPE,
  contains: TEXT_ONLY,
  starts_with: TEXT_ONLY,
  ends_with: TEXT_ONLY,
  greater_than: NUMBER_ONLY,
  greater_than_or_equal: NUMBER_ONLY,
  less_than: NUMBER_ONLY,
  less_than_or_equal: NUMBER_ONLY,
};
