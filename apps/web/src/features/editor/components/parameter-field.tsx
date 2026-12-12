'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { SelectField } from '@/components/select-field';
import { TextAreaField } from '@/components/text-area-field';
import { TextField } from '@/components/text-field';
import { useBooleanChoices } from '@/features/editor/lib/choices';
import { fitsParameter, type Parameter } from '@/features/editor/lib/draft';

type ParameterFieldProps = {
  name: string;
  parameter: Parameter;
  isRequired: boolean;
  text: string;
  error?: ReactNode;
  onWrite: (text: string) => void;
};

function labelOf(name: string): string {
  const words = name.replaceAll('_', ' ');
  return words.charAt(0).toLocaleUpperCase() + words.slice(1);
}

export function ParameterField({
  name,
  parameter,
  isRequired,
  text,
  error,
  onWrite,
}: ParameterFieldProps) {
  const t = useTranslations('Editor');
  const booleanChoices = useBooleanChoices();
  const choices =
    parameter.type === 'boolean'
      ? booleanChoices
      : 'enum' in parameter
        ? parameter.enum?.map((value) => ({ value, label: value }))
        : undefined;
  const [isFreeText] = useState(() => !fitsParameter(text, parameter));
  const field = {
    label: isRequired ? labelOf(name) : t('optional', { name: labelOf(name) }),
    hint: parameter.description,
    error,
    required: isRequired,
  };

  if (choices && !isFreeText) {
    return (
      <SelectField
        {...field}
        value={text}
        placeholder={t('choose')}
        choices={choices}
        onChoose={onWrite}
      />
    );
  }
  if (parameter.type === 'string' || isFreeText) {
    return (
      <TextAreaField
        {...field}
        value={text}
        onChange={(event) => onWrite(event.target.value)}
      />
    );
  }
  return (
    <TextField
      {...field}
      type="number"
      step={parameter.type === 'integer' ? 1 : 'any'}
      min={'minimum' in parameter ? parameter.minimum : undefined}
      max={'maximum' in parameter ? parameter.maximum : undefined}
      value={text}
      onChange={(event) => onWrite(event.target.value)}
    />
  );
}
