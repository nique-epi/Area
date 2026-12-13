import type { z } from 'zod';
import type {
  conditionNodeSchema,
  publishedValueSchema,
  workflowDefinitionSchema,
} from '@/workflows/definitions/validators/workflow-definition.schema.ts';

/** A workflow as a flat list of nodes, each naming the node that follows it. */
export type WorkflowDefinition = z.infer<typeof workflowDefinitionSchema>;

/** A trigger, a reaction or a condition of a workflow. */
export type WorkflowNode = WorkflowDefinition['nodes'][number];

/** The node whose action starts the runs of a workflow. */
export type TriggerNode = Extract<WorkflowNode, { type: 'trigger' }>;

/** The node that asks a service to do something. */
export type ReactionNode = Extract<WorkflowNode, { type: 'reaction' }>;

/** The node that sends a run into one of two branches. */
export type ConditionNode = z.infer<typeof conditionNodeSchema>;

/** A value a node publishes, or a literal a parameter or a condition holds. */
export type PublishedValue = z.infer<typeof publishedValueSchema>;

/** The published key of an earlier node, as a condition or a `{{ … }}` names it. */
export type Reference = ConditionNode['reference'];

/** What the nodes of a run have published so far, by node id then by key. */
export type PublishedByNode = Record<
  string,
  Record<string, PublishedValue | null | undefined>
>;

/** One reason a definition is refused, with the place it was found. */
export type { RequestProblem as DefinitionProblem } from '@/app.validation.ts';
