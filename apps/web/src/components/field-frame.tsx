import { type ReactNode, useId } from 'react';

export const CONTROL_STYLES =
  'w-full rounded-control border border-input bg-background px-3 text-base text-foreground outline-none transition-shadow duration-150 ease-brand focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 aria-invalid:border-2 aria-invalid:border-destructive';

export type FieldProps = {
  label: string;
  hint?: string;
  error?: ReactNode;
};

type ControlProps = {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
};

export function FieldFrame({
  label,
  hint,
  error,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const descriptions = [hint && hintId, error && errorId].filter(Boolean);

  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="font-semibold text-sm">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-muted-foreground text-sm">
          {hint}
        </p>
      ) : null}
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': descriptions.join(' ') || undefined,
      })}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="font-medium text-destructive text-sm"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
