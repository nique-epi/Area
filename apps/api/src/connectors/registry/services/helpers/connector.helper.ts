import type {
  NodeDefinition,
  ServiceDefinition,
} from '@/connectors/registry/models/connector.model.ts';

const repeated = (values: string[]) => [
  ...new Set(values.filter((value, index) => values.indexOf(value) !== index)),
];

function nodeProblems(serviceId: string, node: NodeDefinition): string[] {
  const where = `${serviceId}.${node.id}`;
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

function serviceProblems(service: ServiceDefinition): string[] {
  const nodes = [...service.actions, ...service.reactions];
  return [
    ...repeated(nodes.map(({ id }) => id)).map(
      (id) => `${service.id} declares "${id}" twice`,
    ),
    ...nodes.flatMap((node) => nodeProblems(service.id, node)),
  ];
}

/** Lists what makes a set of service definitions inconsistent; empty when they are valid. */
export function catalogueProblems(services: ServiceDefinition[]): string[] {
  return [
    ...repeated(services.map(({ id }) => id)).map(
      (id) => `two connectors use the id "${id}"`,
    ),
    ...services.flatMap(serviceProblems),
  ];
}
