import type { ComponentProps, ReactNode } from 'react';
import {
  CONTROL_STYLES,
  FieldFrame,
  type FieldProps,
} from '@/components/field-frame';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> &
  FieldProps & { trailing?: ReactNode };

export function TextField({
  label,
  hint,
  error,
  trailing,
  ...input
}: TextFieldProps) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <div className="relative">
          <input
            {...control}
            className={`h-11 ${CONTROL_STYLES} ${trailing ? 'pr-28' : ''}`}
            {...input}
          />
          {trailing ? (
            <div className="absolute inset-y-0 right-1 flex items-center">
              {trailing}
            </div>
          ) : null}
        </div>
      )}
    </FieldFrame>
  );
}
