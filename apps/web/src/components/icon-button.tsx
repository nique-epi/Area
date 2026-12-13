import type { ComponentProps } from 'react';

const ICON_PATHS = {
  up: 'M10 16V4M5 9l5-5 5 5',
  down: 'M10 4v12M5 11l5 5 5-5',
  remove: 'M5 5l10 10M15 5L5 15',
} as const;

export const ICON_BUTTON_STYLES =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-foreground transition-colors duration-150 ease-brand hover:bg-coconut focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2';

type IconButtonProps = Omit<
  ComponentProps<'button'>,
  'type' | 'children' | 'aria-label' | 'aria-disabled' | 'disabled'
> & {
  icon: keyof typeof ICON_PATHS;
  label: string;
  isDisabled?: boolean;
};

export function IconButton({
  icon,
  label,
  isDisabled = false,
  onClick,
  ...button
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={isDisabled || undefined}
      onClick={isDisabled ? undefined : onClick}
      className={`${ICON_BUTTON_STYLES} aria-disabled:opacity-40`}
      {...button}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5 fill-none stroke-2 stroke-current"
      >
        <path d={ICON_PATHS[icon]} strokeLinecap="round" />
      </svg>
    </button>
  );
}
