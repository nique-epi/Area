import { z } from 'zod';
import {
  CONDITION_OPERATORS,
  NODE_ID_PATTERN,
} from '@/workflows/definitions/constants/definitions.constants.ts';

const nodeId = z
  .string()
  .regex(
    NODE_ID_PATTERN,
    'a node id starts with a letter and holds letters, digits and underscores only',
  );
const catalogueId = z.string().min(1);
/** Shape of a value a node publishes, or of a literal a parameter or a condition holds. */
export const publishedValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
]);
const parameters = z.record(z.string(), publishedValueSchema);
const successor = nodeId.nullable();

const triggerNodeSchema = z.strictObject({
  id: nodeId,
  type: z.literal('trigger'),
  service: catalogueId,
  action: catalogueId,
  parameters,
  next: successor,
});

const reactionNodeSchema = z.strictObject({
  id: nodeId,
  type: z.literal('reaction'),
  service: catalogueId,
  reaction: catalogueId,
  parameters,
  next: successor,
});

/** Shape of the node that sends a run into one of two branches. */
export const conditionNodeSchema = z.strictObject({
  id: nodeId,
  type: z.literal('condition'),
  reference: z.strictObject({ node: nodeId, key: z.string().min(1) }),
  operator: z.enum(CONDITION_OPERATORS),
  value: publishedValueSchema,
  then: successor,
  else: successor,
});

/** Shape of the JSON a workflow stores in its `definition` column. */
export const workflowDefinitionSchema = z.strictObject({
  nodes: z
    .array(
      z.discriminatedUnion('type', [
        triggerNodeSchema,
        reactionNodeSchema,
        conditionNodeSchema,
      ]),
    )
    .min(1),
});
