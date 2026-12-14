'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/button';
import { SelectField } from '@/components/select-field';
import { TextAreaField } from '@/components/text-area-field';
import { TextField } from '@/components/text-field';
import { useBooleanChoices } from '@/features/editor/lib/choices';
import { fitsParameter, type Parameter } from '@/features/editor/lib/draft';

type ParameterFieldProps = {
  name: string;
  parameter: Parameter;
  isRequired: boolean;
  canReference: boolean;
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
  canReference,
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
  const [isReference, setIsReference] = useState(
    () => !fitsParameter(text, parameter),
  );
  const label = labelOf(name);
  const field = {
    label: isRequired ? label : t('optional', { name: label }),
    hint:
      isReference && canReference
        ? [parameter.description, t('reference.hint')].filter(Boolean).join(' ')
        : parameter.description,
    error,
    required: isRequired,
  };
  const textArea = (
    <TextAreaField
      {...field}
      value={text}
      onChange={(event) => onWrite(event.target.value)}
    />
  );

  if (!choices && parameter.type === 'string') {
    return textArea;
  }

  function switchMode() {
    if (isReference && !fitsParameter(text, parameter)) {
      onWrite('');
    }
    setIsReference(!isReference);
  }

  function control() {
    if (isReference) {
      return textArea;
    }
    if (choices) {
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

  if (!canReference) {
    return control();
  }

  const action = isReference ? 'fixed' : 'use';
  return (
    <div className="grid content-start gap-2">
      {control()}
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        aria-label={t(`reference.${action}For`, { name: label })}
        onClick={switchMode}
      >
        {t(`reference.${action}`)}
      </Button>
    </div>
  );
}
