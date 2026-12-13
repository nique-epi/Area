'use client';

import { useTranslations } from 'next-intl';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import { ServerNotices } from '@/features/editor/components/server-message';
import { choiceValue, useBooleanChoices } from '@/features/editor/lib/choices';
import {
  type Condition,
  comparedValue,
  type Operator,
  operatorsFor,
  type PublishedValue,
  type Step,
} from '@/features/editor/lib/draft';
import type { PlacedProblem } from '@/features/editor/lib/problems';

type ConditionFieldsProps = {
  condition: Condition;
  values: PublishedValue[];
  nameOf: (source: Step) => string;
  problems: PlacedProblem[];
  onCompareWith: (value: PublishedValue | undefined) => void;
  onChange: (change: Partial<Condition>) => void;
};

export function ConditionFields({
  condition,
  values,
  nameOf,
  problems,
  onCompareWith,
  onChange,
}: ConditionFieldsProps) {
  const t = useTranslations('Editor');
  const booleanChoices = useBooleanChoices();
  const chosen = comparedValue(condition, values);
  const value = {
    label: t('condition.value'),
    value: condition.value,
    required: true,
  };

  return (
    <div className="grid gap-4">
      <SelectField
        label={t('condition.compared')}
        hint={values.length === 0 ? t('condition.nothingToCompare') : undefined}
        placeholder={t('choose')}
        value={choiceValue(condition.source, condition.key)}
        choices={values.map(({ source, key, description }) => ({
          value: choiceValue(source.id, key),
          label: t('condition.source', {
            step: nameOf(source),
            data: description,
          }),
        }))}
        onChoose={(choice) =>
          onCompareWith(
            values.find(
              ({ source, key }) => choiceValue(source.id, key) === choice,
            ),
          )
        }
        required
      />
      {chosen ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={t('condition.operator')}
            placeholder={t('choose')}
            value={condition.operator}
            choices={operatorsFor(chosen.type).map((operator) => ({
              value: operator,
              label: t(`operators.${operator}`),
            }))}
            onChoose={(operator) =>
              onChange({ operator: operator as Operator })
            }
            required
          />
          {chosen.type === 'boolean' ? (
            <SelectField
              {...value}
              placeholder={t('choose')}
              choices={booleanChoices}
              onChoose={(text) => onChange({ value: text })}
            />
          ) : (
            <TextField
              {...value}
              type={chosen.type === 'number' ? 'number' : 'text'}
              step="any"
              onChange={(event) => onChange({ value: event.target.value })}
            />
          )}
        </div>
      ) : null}
      <ServerNotices problems={problems} />
    </div>
  );
}
