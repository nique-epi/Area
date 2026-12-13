import type { ComponentProps } from 'react';
import {
  CONTROL_STYLES,
  FieldFrame,
  type FieldProps,
} from '@/components/field-frame';

export type SelectOption = { value: string; label: string };

type SelectGroup = { label: string; options: SelectOption[] };

type SelectFieldProps = Omit<
  ComponentProps<'select'>,
  'id' | 'value' | 'onChange' | 'children'
> &
  FieldProps & {
    value: string;
    placeholder: string;
    choices: (SelectOption | SelectGroup)[];
    onChoose: (value: string) => void;
  };

function Option({ value, label }: SelectOption) {
  return <option value={value}>{label}</option>;
}

export function SelectField({
  label,
  hint,
  error,
  value,
  placeholder,
  choices,
  onChoose,
  ...select
}: SelectFieldProps) {
  const isOffered = choices
    .flatMap((choice) => ('options' in choice ? choice.options : [choice]))
    .some((option) => option.value === value);

  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <select
          {...control}
          value={isOffered ? value : ''}
          onChange={(event) => onChoose(event.target.value)}
          className={`h-11 ${CONTROL_STYLES}`}
          {...select}
        >
          <option value="">{placeholder}</option>
          {choices.map((choice) =>
            'options' in choice ? (
              <optgroup key={choice.label} label={choice.label}>
                {choice.options.map((option) => (
                  <Option key={option.value} {...option} />
                ))}
              </optgroup>
            ) : (
              <Option key={choice.value} {...choice} />
            ),
          )}
        </select>
      )}
    </FieldFrame>
  );
}
