import type { ComponentProps } from 'react';

import {
  FormControl,
  FormControlLabel,
  FormControlLabelText,
} from '@/core/ui/form-control';
import { Input, InputField } from '@/core/ui/input';

type FieldProps = ComponentProps<typeof InputField> & { label: string };

export function Field({ label, ...inputProps }: FieldProps) {
  return (
    <FormControl>
      <FormControlLabel>
        <FormControlLabelText>{label}</FormControlLabelText>
      </FormControlLabel>
      <Input>
        <InputField aria-label={label} {...inputProps} />
      </Input>
    </FormControl>
  );
}
