import { TEMPLATE_PATTERN } from '@/workflows/definitions/constants/definitions.constants.ts';
import type {
  PublishedByNode,
  PublishedValue,
  Reference,
} from '@/workflows/definitions/models/workflow-definition.model.ts';
import {
  referenceIn,
  templates,
} from '@/workflows/definitions/services/helpers/reference.helper.ts';

/** Error thrown when a parameter names a value that no node published during the run. */
export class MissingValueError extends Error {
  override readonly name = 'MissingValueError';

  constructor(readonly reference: Reference) {
    super(
      `"${reference.node}" published no "${reference.key}" during this run`,
    );
  }
}

/** Reads the value a reference names among what the run published, and refuses a missing one. */
export function publishedValue(
  published: PublishedByNode,
  reference: Reference,
): PublishedValue {
  const value =
    Object.hasOwn(published, reference.node) &&
    Object.hasOwn(published[reference.node], reference.key)
      ? published[reference.node][reference.key]
      : undefined;
  if (value === undefined || value === null) {
    throw new MissingValueError(reference);
  }
  return value;
}

function resolvedValue(
  value: PublishedValue,
  published: PublishedByNode,
): PublishedValue {
  if (typeof value !== 'string') {
    return value;
  }
  const [only] = templates(value);
  if (only?.reference && only.text === value) {
    return publishedValue(published, only.reference);
  }
  return value.replace(TEMPLATE_PATTERN, (text: string, inside: string) => {
    const reference = referenceIn(inside);
    return reference ? String(publishedValue(published, reference)) : text;
  });
}

/** Copies the values earlier nodes published into the `{{ … }}` of a node's parameters. */
export function resolvedParameters(
  parameters: Record<string, PublishedValue>,
  published: PublishedByNode,
): Record<string, PublishedValue> {
  return Object.fromEntries(
    Object.entries(parameters).map(([name, value]) => [
      name,
      resolvedValue(value, published),
    ]),
  );
}
