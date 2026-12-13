import type {
  CatalogNodeDto,
  CatalogServiceDto,
  LibraryCreateBodyDefinition,
  LibraryCreateBodyDefinitionNodesItem,
  ParameterSchemaDtoProperties,
  PublishedKeyDto,
  PublishedKeyDtoType,
  WorkflowDtoDefinition,
} from '@/lib/api-client';

type DefinitionNode = LibraryCreateBodyDefinitionNodesItem;
type ConditionNode = Extract<DefinitionNode, { type: 'condition' }>;
type ServiceNode = Exclude<DefinitionNode, ConditionNode>;

export type Parameter = ParameterSchemaDtoProperties[string];

export type NodeKind = 'actions' | 'reactions';

export type Operator = ConditionNode['operator'];

export type Branch = 'before' | 'yes' | 'no';

export type Step = {
  id: string;
  service: string;
  node: string;
  parameters: Record<string, string>;
  saved: ServiceNode['parameters'];
};

export type Condition = {
  id: string;
  source: string;
  key: string;
  operator: Operator;
  value: string;
};

export type Draft = {
  trigger: Step;
  condition: Condition | null;
  steps: Record<Branch, Step[]>;
  lastNumber: number;
};

export type PublishedValue = PublishedKeyDto & { source: Step };

const TRIGGER_ID = 'trigger';

const NUMBERED_ID = /^node_(\d+)$/;

export const BOOLEAN_TEXTS = ['true', 'false'] as const;

const OPERAND_TYPES: Record<Operator, readonly PublishedKeyDtoType[]> = {
  contains: ['string'],
  equals: ['string', 'number', 'boolean'],
  not_equals: ['string', 'number', 'boolean'],
  starts_with: ['string'],
  ends_with: ['string'],
  greater_than: ['number'],
  greater_than_or_equal: ['number'],
  less_than: ['number'],
  less_than_or_equal: ['number'],
};

export function operatorsFor(type: PublishedKeyDtoType): Operator[] {
  return (Object.keys(OPERAND_TYPES) as Operator[]).filter((operator) =>
    OPERAND_TYPES[operator].includes(type),
  );
}

export function branchesOf({ condition }: Draft): Branch[] {
  return condition ? ['before', 'yes', 'no'] : ['before'];
}

export function reactionsOf({ steps }: Draft): Step[] {
  return [...steps.before, ...steps.yes, ...steps.no];
}

export function catalogueNodeOf(
  kind: NodeKind,
  step: Step,
  services: CatalogServiceDto[],
): CatalogNodeDto | undefined {
  return services
    .find(({ id }) => id === step.service)
    ?.[kind].find(({ id }) => id === step.node);
}

export function valuesBeforeCondition(
  draft: Draft,
  services: CatalogServiceDto[],
): PublishedValue[] {
  const publishedBy = (kind: NodeKind, source: Step) =>
    (catalogueNodeOf(kind, source, services)?.publishes ?? []).map((key) => ({
      ...key,
      source,
    }));
  return [
    ...publishedBy('actions', draft.trigger),
    ...draft.steps.before.flatMap((step) => publishedBy('reactions', step)),
  ];
}

export function comparedValue(
  condition: Condition,
  values: PublishedValue[],
): PublishedValue | undefined {
  return values.find(
    ({ source, key }) =>
      source.id === condition.source && key === condition.key,
  );
}

function numberedId(number: number): string {
  return `node_${number}`;
}

function lastNumberOf(nodes: DefinitionNode[]): number {
  return Math.max(
    1,
    ...nodes.map(({ id }) => Number(NUMBERED_ID.exec(id)?.[1] ?? 1)),
  );
}

function emptyStep(id: string): Step {
  return { id, service: '', node: '', parameters: {}, saved: {} };
}

export function newDraft(): Draft {
  return addStep(
    {
      trigger: emptyStep(TRIGGER_ID),
      condition: null,
      steps: { before: [], yes: [], no: [] },
      lastNumber: 1,
    },
    'before',
  );
}

export function addStep(draft: Draft, branch: Branch): Draft {
  const step = emptyStep(numberedId(draft.lastNumber + 1));
  return {
    ...draft,
    lastNumber: draft.lastNumber + 1,
    steps: { ...draft.steps, [branch]: [...draft.steps[branch], step] },
  };
}

export function removeStep(draft: Draft, id: string): Draft {
  const keep = (step: Step) => step.id !== id;
  const { before, yes, no } = draft.steps;
  return {
    ...withoutReferenceTo(draft, id),
    steps: {
      before: before.filter(keep),
      yes: yes.filter(keep),
      no: no.filter(keep),
    },
  };
}

export function changeCondition(
  draft: Draft,
  change: Partial<Condition>,
): Draft {
  return draft.condition
    ? { ...draft, condition: { ...draft.condition, ...change } }
    : draft;
}

function withoutReferenceTo(draft: Draft, id: string): Draft {
  return draft.condition?.source === id
    ? changeCondition(draft, { source: '', key: '', value: '' })
    : draft;
}

function withStep(draft: Draft, changed: Step): Draft {
  const replace = (step: Step) => (step.id === changed.id ? changed : step);
  const { before, yes, no } = draft.steps;
  return {
    ...draft,
    trigger: replace(draft.trigger),
    steps: {
      before: before.map(replace),
      yes: yes.map(replace),
      no: no.map(replace),
    },
  };
}

export function chooseNode(
  draft: Draft,
  step: Step,
  service: string,
  node: string,
): Draft {
  return withStep(withoutReferenceTo(draft, step.id), {
    id: step.id,
    service,
    node,
    parameters: {},
    saved: {},
  });
}

export function setParameter(
  draft: Draft,
  step: Step,
  name: string,
  text: string,
): Draft {
  return withStep(draft, {
    ...step,
    parameters: { ...step.parameters, [name]: text },
  });
}

export function addCondition(draft: Draft): Draft {
  return {
    ...draft,
    lastNumber: draft.lastNumber + 1,
    condition: {
      id: numberedId(draft.lastNumber + 1),
      source: '',
      key: '',
      operator: 'contains',
      value: '',
    },
    steps: { before: [], yes: draft.steps.before, no: [] },
  };
}

export function removeCondition(draft: Draft): Draft {
  return {
    ...draft,
    condition: null,
    steps: { before: reactionsOf(draft), yes: [], no: [] },
  };
}

export function compareWith(
  draft: Draft,
  value: PublishedValue | undefined,
): Draft {
  return changeCondition(draft, {
    source: value?.source.id ?? '',
    key: value?.key ?? '',
    operator: operatorsFor(value?.type ?? 'string')[0],
    value: '',
  });
}

export function moveStep(draft: Draft, id: string, offset: -1 | 1): Draft {
  const branches = branchesOf(draft);
  const branch = branches.find((name) =>
    draft.steps[name].some((step) => step.id === id),
  );
  if (!branch) return draft;
  const list = draft.steps[branch];
  const index = list.findIndex((step) => step.id === id);
  const place = index + offset;
  const staysInList = place >= 0 && place < list.length;
  const target = staysInList
    ? branch
    : branches[branches.indexOf(branch) + offset];
  if (!target) return draft;
  const steps = { ...draft.steps, [branch]: list.toSpliced(index, 1) };
  const entry = offset === 1 ? 0 : steps[target].length;
  return {
    ...draft,
    steps: {
      ...steps,
      [target]: steps[target].toSpliced(
        staysInList ? place : entry,
        0,
        list[index],
      ),
    },
  };
}

function nodesOf(definition: WorkflowDtoDefinition): DefinitionNode[] {
  return Array.isArray(definition.nodes) ? definition.nodes : [];
}

function stepFrom(node: ServiceNode): Step {
  return {
    id: node.id,
    service: node.service,
    node: node.type === 'trigger' ? node.action : node.reaction,
    parameters: Object.fromEntries(
      Object.entries(node.parameters).map(([name, value]) => [
        name,
        String(value),
      ]),
    ),
    saved: node.parameters,
  };
}

export function draftFrom(definition: WorkflowDtoDefinition): Draft | null {
  const nodes = nodesOf(definition);
  const trigger = nodes.find((node) => node.type === 'trigger');
  if (!trigger) return null;

  const chainFrom = (first: string | null) => {
    const steps: Step[] = [];
    let node = nodes.find(({ id }) => id === first);
    while (node && node.type !== 'condition' && steps.length < nodes.length) {
      const { next } = node;
      steps.push(stepFrom(node));
      node = nodes.find(({ id }) => id === next);
    }
    return {
      steps,
      condition: node?.type === 'condition' ? node : undefined,
    };
  };

  const { steps: before, condition } = chainFrom(trigger.next);
  const yes = condition ? chainFrom(condition.then).steps : [];
  const no = condition ? chainFrom(condition.else).steps : [];
  const read = [trigger, condition, ...before, ...yes, ...no].filter(Boolean);
  if (read.length !== nodes.length) return null;

  return {
    trigger: stepFrom(trigger),
    condition: condition
      ? {
          id: condition.id,
          source: condition.reference.node,
          key: condition.reference.key,
          operator: condition.operator,
          value: String(condition.value),
        }
      : null,
    steps: { before, yes, no },
    lastNumber: lastNumberOf(nodes),
  };
}

function typedValue(text: string, type: Parameter['type']) {
  if (type === 'string') return text;
  if (type === 'boolean') {
    return BOOLEAN_TEXTS.some((known) => known === text)
      ? text === 'true'
      : text;
  }
  const number = Number(text);
  return text.trim() === '' || !Number.isFinite(number) ? text : number;
}

export function fitsParameter(text: string, parameter: Parameter): boolean {
  if (text === '') return true;
  if ('enum' in parameter && parameter.enum) {
    return parameter.enum.includes(text);
  }
  return (
    parameter.type === 'string' ||
    typeof typedValue(text, parameter.type) !== 'string'
  );
}

function valueToSend(step: Step, name: string, type: Parameter['type']) {
  const text = step.parameters[name] ?? '';
  const saved = step.saved[name];
  if (saved !== undefined && String(saved) === text) return saved;
  return text === '' ? undefined : typedValue(text, type);
}

function parametersOf(step: Step, declared: CatalogNodeDto | undefined) {
  if (!declared) return step.saved;
  return Object.fromEntries(
    Object.entries(declared.parameters.properties).flatMap(
      ([name, { type }]) => {
        const value = valueToSend(step, name, type);
        return value === undefined ? [] : [[name, value]];
      },
    ),
  );
}

export function definitionFrom(
  draft: Draft,
  services: CatalogServiceDto[],
): LibraryCreateBodyDefinition {
  const { trigger, condition, steps } = draft;
  const parameters = (kind: NodeKind, step: Step) =>
    parametersOf(step, catalogueNodeOf(kind, step, services));
  const chain = (list: Step[], after: string | null): DefinitionNode[] =>
    list.map((step, index) => ({
      id: step.id,
      type: 'reaction',
      service: step.service,
      reaction: step.node,
      parameters: parameters('reactions', step),
      next: list[index + 1]?.id ?? after,
    }));
  const first = (list: Step[]) => list[0]?.id ?? null;

  return {
    nodes: [
      {
        id: trigger.id,
        type: 'trigger',
        service: trigger.service,
        action: trigger.node,
        parameters: parameters('actions', trigger),
        next: first(steps.before) ?? condition?.id ?? null,
      },
      ...chain(steps.before, condition?.id ?? null),
      ...(condition
        ? [
            {
              id: condition.id,
              type: 'condition' as const,
              reference: { node: condition.source, key: condition.key },
              operator: condition.operator,
              value: typedValue(
                condition.value,
                comparedValue(condition, valuesBeforeCondition(draft, services))
                  ?.type ?? 'string',
              ),
              then: first(steps.yes),
              else: first(steps.no),
            },
          ]
        : []),
      ...chain(steps.yes, null),
      ...chain(steps.no, null),
    ],
  };
}
