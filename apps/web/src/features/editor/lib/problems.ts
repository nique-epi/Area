import type { LibraryCreateBodyDefinition, ProblemDto } from '@/lib/api-client';

export type PlacedProblem = {
  nodeId: string | null;
  field: string;
  message: string;
};

const NODE_PATH = /^definition\.nodes\.(\d+)\.?(.*)$/;

const NAME_FIELD = 'name';

export function placeProblems(
  problems: ProblemDto[],
  { nodes }: LibraryCreateBodyDefinition,
): PlacedProblem[] {
  return problems.map(({ path, message }) => {
    const [, index, field] = NODE_PATH.exec(path) ?? [];
    const node = index === undefined ? undefined : nodes[Number(index)];
    return node
      ? { nodeId: node.id, field, message }
      : { nodeId: null, field: path, message };
  });
}

export function parameterField(name: string): string {
  return `parameters.${name}`;
}

export function nodeProblems(
  problems: PlacedProblem[],
  id: string,
): PlacedProblem[] {
  return problems.filter(({ nodeId }) => nodeId === id);
}

export function nameProblem(
  problems: PlacedProblem[],
): PlacedProblem | undefined {
  return problems.find(
    ({ nodeId, field }) => nodeId === null && field === NAME_FIELD,
  );
}

export function workflowProblems(problems: PlacedProblem[]): PlacedProblem[] {
  return problems.filter(
    ({ nodeId, field }) => nodeId === null && field !== NAME_FIELD,
  );
}
