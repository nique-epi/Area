import type { ComponentProps } from 'react';
import {
  CONTROL_STYLES,
  FieldFrame,
  type FieldProps,
} from '@/components/field-frame';

type TextAreaFieldProps = Omit<ComponentProps<'textarea'>, 'id'> & FieldProps;

export function TextAreaField({
  label,
  hint,
  error,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          {...control}
          rows={1}
          className={`field-sizing-content min-h-11 py-2 ${CONTROL_STYLES}`}
          {...textarea}
        />
      )}
    </FieldFrame>
  );
}
