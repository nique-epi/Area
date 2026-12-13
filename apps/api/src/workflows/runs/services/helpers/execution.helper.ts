import {
  type ParameterSchema,
  type PublishedValues,
  ReactionNotSupportedError,
  UnknownServiceError,
} from '@/connectors/registry/index.ts';
import {
  ConditionTypeError,
  InvalidDefinitionException,
  MissingValueError,
  type PublishedByNode,
  publishedValue,
  type ReactionNode,
  resolvedParameters,
  successorAfter,
  type WorkflowDefinition,
  type WorkflowNode,
} from '@/workflows/definitions/index.ts';
import type { RunFailure } from '@/workflows/runs/models/workflow-run.model.ts';
import {
  failureMessage,
  RunError,
} from '@/workflows/runs/services/helpers/failure.helper.ts';

/** Error thrown when a run stops on a node, carrying the id of that node. */
export class NodeFailedError extends Error {
  override readonly name = 'NodeFailedError';

  constructor(
    readonly nodeId: string,
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
  }
}

/** Error thrown when a substituted value is not of the type its parameter declares. */
export class ParameterTypeError extends RunError {
  override readonly name = 'ParameterTypeError';

  constructor(
    readonly parameter: string,
    expected: string,
    actual: string,
  ) {
    super(
      `the parameter "${parameter}" expects the type ${expected}, got ${actual}`,
    );
  }
}

/** Carries out one reaction node with its substituted parameters and gives what it publishes. */
export type Reaction = (
  node: ReactionNode,
  parameters: PublishedValues,
) => Promise<PublishedValues>;

const ACCEPTED: Record<
  ParameterSchema['properties'][string]['type'],
  (value: PublishedValues[string]) => boolean
> = {
  string: (value) => typeof value === 'string',
  integer: (value) => Number.isInteger(value),
  number: (value) => typeof value === 'number',
  boolean: (value) => typeof value === 'boolean',
};

/** Refuses a parameter whose value is not of the type the catalogue declares for it. */
export function checkedParameters(
  parameters: PublishedValues,
  schema: ParameterSchema,
): PublishedValues {
  for (const [name, value] of Object.entries(parameters)) {
    const declared = Object.hasOwn(schema.properties, name)
      ? schema.properties[name].type
      : undefined;
    if (declared && !ACCEPTED[declared](value)) {
      throw new ParameterTypeError(name, declared, typeof value);
    }
  }
  return parameters;
}

async function successorOf(
  node: WorkflowNode,
  published: PublishedByNode,
  react: Reaction,
): Promise<string | null> {
  try {
    if (node.type === 'condition') {
      return successorAfter(node, publishedValue(published, node.reference));
    }
    if (node.type === 'reaction') {
      published[node.id] = await react(
        node,
        resolvedParameters(node.parameters, published),
      );
    }
    return node.next;
  } catch (error) {
    throw new NodeFailedError(node.id, error);
  }
}

/** Follows the nodes of a definition from its trigger and carries out each reaction on the way. */
export async function runNodes(
  definition: WorkflowDefinition,
  trigger: PublishedValues,
  react: Reaction,
): Promise<void> {
  const nodes = new Map(definition.nodes.map((node) => [node.id, node]));
  const start = definition.nodes.find(({ type }) => type === 'trigger');
  const published: PublishedByNode = start ? { [start.id]: trigger } : {};
  let node = start;
  while (node) {
    const next = await successorOf(node, published, react);
    node = next === null ? undefined : nodes.get(next);
  }
}

const READABLE = [
  ConditionTypeError,
  InvalidDefinitionException,
  MissingValueError,
  ReactionNotSupportedError,
  UnknownServiceError,
];

function readable(error: unknown): unknown {
  return READABLE.some((kind) => error instanceof kind)
    ? new RunError((error as Error).message)
    : error;
}

/** Says what to record for a run that stopped on an error: the node to blame and the text its owner may read. */
export function failureOf(error: unknown): RunFailure {
  const failed = error instanceof NodeFailedError;
  return {
    failedNodeId: failed ? error.nodeId : null,
    error: failureMessage(readable(failed ? error.cause : error)),
  };
}
