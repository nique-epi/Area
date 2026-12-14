'use client';

import { useTranslations } from 'next-intl';
import { SelectField } from '@/components/select-field';
import { ParameterField } from '@/features/editor/components/parameter-field';
import {
  ServerMessage,
  ServerNotices,
} from '@/features/editor/components/server-message';
import { choiceValue } from '@/features/editor/lib/choices';
import {
  catalogueNodeOf,
  type NodeKind,
  type Step,
} from '@/features/editor/lib/draft';
import {
  type PlacedProblem,
  parameterField,
} from '@/features/editor/lib/problems';
import type { CatalogServiceDto } from '@/lib/api-client';

type StepFieldsProps = {
  kind: NodeKind;
  step: Step;
  services: CatalogServiceDto[];
  problems: PlacedProblem[];
  onChoose: (service: string, node: string) => void;
  onWrite: (name: string, text: string) => void;
};

export function StepFields({
  kind,
  step,
  services,
  problems,
  onChoose,
  onWrite,
}: StepFieldsProps) {
  const t = useTranslations('Editor');
  const offered = services.filter((service) => service[kind].length > 0);
  const chosen = catalogueNodeOf(kind, step, services);
  const parameters = Object.entries(chosen?.parameters.properties ?? {});
  const fields = parameters.map(([name]) => parameterField(name));
  const otherProblems = problems.filter(({ field }) => !fields.includes(field));

  function choose(value: string) {
    const [service, node] = value ? JSON.parse(value) : ['', ''];
    onChoose(service, node);
  }

  return (
    <div className="grid gap-4">
      <SelectField
        label={t(`${kind}.label`)}
        hint={chosen?.description}
        placeholder={t(`${kind}.placeholder`)}
        value={choiceValue(step.service, step.node)}
        choices={offered.map((service) => ({
          label: service.name,
          options: service[kind].map(({ id, name }) => ({
            value: choiceValue(service.id, id),
            label: name,
          })),
        }))}
        onChoose={choose}
        required
      />
      {parameters.map(([name, parameter]) => {
        const problem = problems.find(
          ({ field }) => field === parameterField(name),
        );
        return (
          <ParameterField
            key={`${step.id} ${step.service} ${step.node} ${name}`}
            name={name}
            parameter={parameter}
            isRequired={chosen?.parameters.required.includes(name) ?? false}
            canReference={kind === 'reactions'}
            text={step.parameters[name] ?? ''}
            error={
              problem ? <ServerMessage message={problem.message} /> : undefined
            }
            onWrite={(text) => onWrite(name, text)}
          />
        );
      })}
      <ServerNotices problems={otherProblems} />
    </div>
  );
}
