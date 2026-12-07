import type {
  NodeDefinition,
  ServiceConnector,
} from '../../models/connector.model.js';

const repeated = (values: string[]) => [
  ...new Set(values.filter((value, index) => values.indexOf(value) !== index)),
];

function nodeProblems(connectorId: string, node: NodeDefinition): string[] {
  const where = `${connectorId}.${node.id}`;
  const declared = Object.keys(node.parameters.properties);
  return [
    ...node.parameters.required
      .filter((name) => !declared.includes(name))
      .map((name) => `${where} requires the undeclared parameter "${name}"`),
    ...repeated(node.publishes.map(({ key }) => key)).map(
      (key) => `${where} publishes "${key}" twice`,
    ),
  ];
}

function connectorProblems(connector: ServiceConnector): string[] {
  const nodes = [...connector.actions, ...connector.reactions];
  return [
    ...repeated(nodes.map(({ id }) => id)).map(
      (id) => `${connector.id} declares "${id}" twice`,
    ),
    ...nodes.flatMap((node) => nodeProblems(connector.id, node)),
  ];
}

/** Lists what makes a set of connectors inconsistent; empty when they are valid. */
export function catalogueProblems(connectors: ServiceConnector[]): string[] {
  return [
    ...repeated(connectors.map(({ id }) => id)).map(
      (id) => `two connectors use the id "${id}"`,
    ),
    ...connectors.flatMap(connectorProblems),
  ];
}
