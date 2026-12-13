import {
  REFERENCE_PATTERN,
  TEMPLATE_PATTERN,
} from '@/workflows/definitions/constants/definitions.constants.ts';
import type { Reference } from '@/workflows/definitions/models/workflow-definition.model.ts';

/** A `{{ … }}` found in a parameter value; `reference` is null when it names no `node.key`. */
export type Template = { text: string; reference: Reference | null };

/** Reads the `node.key` that the inside of a `{{ … }}` names, or null when it holds anything else. */
export function referenceIn(inside: string): Reference | null {
  const match = REFERENCE_PATTERN.exec(inside);
  return match ? { node: match[1], key: match[2] } : null;
}

/** Lists every `{{ … }}` of a parameter value, in order. */
export function templates(value: string): Template[] {
  return [...value.matchAll(TEMPLATE_PATTERN)].map(([text, inside]) => ({
    text,
    reference: referenceIn(inside),
  }));
}
