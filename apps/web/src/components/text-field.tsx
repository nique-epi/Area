import { type ComponentProps, type ReactNode, useId } from 'react';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  error?: string;
  trailing?: ReactNode;
};

export function TextField({
  label,
  error,
  trailing,
  ...input
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold text-sm">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`h-11 w-full rounded-control border border-input bg-background px-3 text-base text-foreground outline-none transition-shadow duration-150 ease-brand focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 aria-invalid:border-2 aria-invalid:border-destructive ${trailing ? 'pr-28' : ''}`}
          {...input}
        />
        {trailing ? (
          <div className="absolute inset-y-0 right-1 flex items-center">
            {trailing}
          </div>
        ) : null}
      </div>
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
