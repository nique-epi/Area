import type { ComponentProps } from 'react';

const VARIANT_STYLES = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  outline:
    'border border-foreground bg-background text-foreground hover:bg-coconut',
} as const;

type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof VARIANT_STYLES;
  isPending?: boolean;
};

export function Button({
  variant = 'primary',
  isPending = false,
  disabled,
  className = '',
  ...button
}: ButtonProps) {
  return (
    <button
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      className={`inline-flex h-11 items-center justify-center rounded-control px-4 font-semibold text-base transition-colors duration-150 ease-brand focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 disabled:opacity-60 ${VARIANT_STYLES[variant]} ${className}`}
      {...button}
    />
  );
}
