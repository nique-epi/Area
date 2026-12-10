import type {
  NodeDefinition,
  PublishedKey,
  ServiceDefinition,
} from '@/connectors/registry/index.ts';
import { OPERAND_TYPES } from '@/workflows/definitions/constants/definitions.constants.ts';
import type {
  ConditionNode,
  DefinitionProblem,
  PublishedValue,
  Reference,
  WorkflowDefinition,
  WorkflowNode,
} from '@/workflows/definitions/models/workflow-definition.model.ts';
import { templates } from '@/workflows/definitions/services/helpers/reference.helper.ts';

type Located = { node: WorkflowNode; path: string };
type ServiceNode = Exclude<WorkflowNode, { type: 'condition' }>;

const problemIf = (
  broken: boolean,
  path: string,
  message: string,
): DefinitionProblem[] => (broken ? [{ path, message }] : []);

const successors = (node: WorkflowNode): [string, string | null][] =>
  node.type === 'condition'
    ? [
        ['then', node.then],
        ['else', node.else],
      ]
    : [['next', node.next]];

const countOf = (nodes: WorkflowNode[], type: WorkflowNode['type']) =>
  nodes.filter((node) => node.type === type).length;

function catalogueNode(
  node: ServiceNode,
  service: ServiceDefinition | undefined,
): NodeDefinition | undefined {
  return node.type === 'trigger'
    ? service?.actions.find(({ id }) => id === node.action)
    : service?.reactions.find(({ id }) => id === node.reaction);
}

function countProblems(
  nodes: WorkflowNode[],
  triggers: number,
): DefinitionProblem[] {
  const conditions = countOf(nodes, 'condition');
  return [
    ...problemIf(
      triggers !== 1,
      'nodes',
      `a workflow has exactly one trigger, found ${triggers}`,
    ),
    ...problemIf(
      countOf(nodes, 'reaction') === 0,
      'nodes',
      'a workflow has at least one reaction',
    ),
    ...problemIf(
      conditions > 1,
      'nodes',
      `a workflow has at most one condition, found ${conditions}`,
    ),
  ];
}

function idProblems(located: Located[]): DefinitionProblem[] {
  return located
    .filter(
      ({ node }, index) =>
        located.findIndex((other) => other.node.id === node.id) !== index,
    )
    .map(({ node, path }) => ({
      path: `${path}.id`,
      message: `the id "${node.id}" is already used`,
    }));
}

function linkProblems(located: Located[]): DefinitionProblem[] {
  const ids = new Set(located.map(({ node }) => node.id));
  const targets = located.flatMap(({ node }) =>
    successors(node).map(([, target]) => target),
  );
  return located.flatMap(({ node, path }) => {
    const incoming = targets.filter((target) => target === node.id).length;
    return [
      ...successors(node)
        .filter(([, target]) => target !== null && !ids.has(target))
        .map(([field, target]) => ({
          path: `${path}.${field}`,
          message: `"${target}" is not a node of this workflow`,
        })),
      ...problemIf(
        node.type === 'trigger' && incoming > 0,
        path,
        'no node leads back to the trigger',
      ),
      ...problemIf(
        node.type !== 'trigger' && incoming > 1,
        path,
        `${incoming} nodes lead to "${node.id}": branches do not merge`,
      ),
      ...problemIf(
        node.type === 'condition' && node.then === null && node.else === null,
        path,
        'a condition needs at least one branch with a reaction',
      ),
    ];
  });
}

function catalogueMismatches(
  { node, path }: Located,
  services: ServiceDefinition[],
): DefinitionProblem[] {
  if (node.type === 'condition') {
    return [];
  }
  const service = services.find(({ id }) => id === node.service);
  if (!service) {
    return problemIf(
      true,
      `${path}.service`,
      `no service "${node.service}" in the catalogue`,
    );
  }
  const declared = catalogueNode(node, service);
  if (!declared) {
    const [kind, id] =
      node.type === 'trigger'
        ? ['action', node.action]
        : ['reaction', node.reaction];
    return problemIf(
      true,
      `${path}.${kind}`,
      `the service "${node.service}" has no ${kind} "${id}"`,
    );
  }
  const names = Object.keys(node.parameters);
  return [
    ...names
      .filter((name) => !Object.hasOwn(declared.parameters.properties, name))
      .map((name) => ({
        path: `${path}.parameters.${name}`,
        message: `"${declared.id}" has no parameter "${name}"`,
      })),
    ...declared.parameters.required
      .filter((name) => !names.includes(name))
      .map((name) => ({
        path: `${path}.parameters`,
        message: `"${declared.id}" requires the parameter "${name}"`,
      })),
  ];
}

function earlierNodes(nodes: WorkflowNode[]): Map<string, WorkflowNode[]> {
  const earlier = new Map<string, WorkflowNode[]>();
  const visit = (node: WorkflowNode, before: WorkflowNode[]): void => {
    if (earlier.has(node.id)) {
      return;
    }
    earlier.set(node.id, before);
    successors(node)
      .flatMap(([, target]) => nodes.find(({ id }) => id === target) ?? [])
      .forEach((next) => visit(next, [...before, node]));
  };
  nodes
    .filter((node) => node.type === 'trigger')
    .forEach((trigger) => visit(trigger, []));
  return earlier;
}

function publishedKey(
  reference: Reference,
  before: WorkflowNode[],
  services: ServiceDefinition[],
): PublishedKey | string {
  const target = before.find(({ id }) => id === reference.node);
  if (!target) {
    return `"${reference.node}" is not an earlier node`;
  }
  if (target.type === 'condition') {
    return `"${reference.node}" is a condition and publishes no value`;
  }
  const declared = catalogueNode(
    target,
    services.find(({ id }) => id === target.service),
  );
  if (!declared) {
    return `"${reference.node}" is not in the catalogue`;
  }
  return (
    declared.publishes.find(({ key }) => key === reference.key) ??
    `"${reference.node}" does not publish "${reference.key}"`
  );
}

function conditionProblems(
  node: ConditionNode,
  path: string,
  before: WorkflowNode[],
  services: ServiceDefinition[],
): DefinitionProblem[] {
  const key = publishedKey(node.reference, before, services);
  if (typeof key === 'string') {
    return [{ path: `${path}.reference`, message: key }];
  }
  return [
    ...problemIf(
      !OPERAND_TYPES[node.operator].includes(key.type),
      `${path}.operator`,
      `"${node.operator}" does not apply to "${key.key}", which is a ${key.type}`,
    ),
    ...problemIf(
      typeof node.value !== key.type,
      `${path}.value`,
      `"${key.key}" is a ${key.type}, the value must be one too`,
    ),
  ];
}

function parameterProblems(
  parameters: Record<string, PublishedValue>,
  path: string,
  before: WorkflowNode[],
  services: ServiceDefinition[],
): DefinitionProblem[] {
  return Object.entries(parameters).flatMap(([name, value]) =>
    (typeof value === 'string' ? templates(value) : []).flatMap(
      ({ text, reference }) => {
        const key = reference
          ? publishedKey(reference, before, services)
          : `${text} is not a reference of the form {{ node.key }}`;
        return typeof key === 'string'
          ? [{ path: `${path}.parameters.${name}`, message: key }]
          : [];
      },
    ),
  );
}

function referenceProblems(
  located: Located[],
  services: ServiceDefinition[],
): DefinitionProblem[] {
  const earlier = earlierNodes(located.map(({ node }) => node));
  return located.flatMap(({ node, path }) => {
    const before = earlier.get(node.id);
    if (!before) {
      return problemIf(
        true,
        path,
        `"${node.id}" is not reachable from the trigger`,
      );
    }
    return node.type === 'condition'
      ? conditionProblems(node, path, before, services)
      : parameterProblems(node.parameters, path, before, services);
  });
}

/** Turns the issues of a refused shape into problems, each with its dotted path. */
export function shapeProblems(
  issues: { path: PropertyKey[]; message: string }[],
): DefinitionProblem[] {
  return issues.map(({ path, message }) => ({
    path: path.map(String).join('.'),
    message,
  }));
}

/** Lists what makes a definition invalid against the catalogue; empty when it can be saved. */
export function definitionProblems(
  { nodes }: WorkflowDefinition,
  services: ServiceDefinition[],
): DefinitionProblem[] {
  const located = nodes.map((node, index) => ({
    node,
    path: `nodes.${index}`,
  }));
  const triggers = countOf(nodes, 'trigger');
  return [
    ...countProblems(nodes, triggers),
    ...idProblems(located),
    ...linkProblems(located),
    ...located.flatMap((entry) => catalogueMismatches(entry, services)),
    ...(triggers === 1 ? referenceProblems(located, services) : []),
  ];
}
