'use client';

import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';

const GAP_WITH_BUTTON_PX = 4;
const GAP_WITH_SCREEN_EDGE_PX = 8;

type ActionsMenuProps = {
  label: string;
  isPending?: boolean;
  children: ReactNode;
};

export function ActionsMenu({
  label,
  isPending = false,
  children,
}: ActionsMenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={label}
        aria-busy={isPending || undefined}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-foreground transition-colors duration-150 ease-brand hover:bg-coconut focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 data-[state=open]:bg-coconut"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5 fill-current"
        >
          <circle cx="10" cy="4" r="1.75" />
          <circle cx="10" cy="10" r="1.75" />
          <circle cx="10" cy="16" r="1.75" />
        </svg>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={GAP_WITH_BUTTON_PX}
          collisionPadding={GAP_WITH_SCREEN_EDGE_PX}
          className="z-10 min-w-40 rounded-lg border border-border bg-background p-1 shadow-lg"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

type ActionsMenuItemProps = {
  onSelect: () => void;
  isDisabled?: boolean;
  children: ReactNode;
};

export function ActionsMenuItem({
  onSelect,
  isDisabled = false,
  children,
}: ActionsMenuItemProps) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      disabled={isDisabled}
      className="flex h-9 cursor-pointer select-none items-center rounded-control px-2 font-medium text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 data-[disabled]:cursor-default data-[highlighted]:bg-coconut data-[disabled]:opacity-60"
    >
      {children}
    </DropdownMenu.Item>
  );
}

export function ActionsMenuDetails({ children }: { children: ReactNode }) {
  return (
    <>
      <DropdownMenu.Separator className="my-1 h-px bg-border" />
      <DropdownMenu.Label className="px-2 py-2 text-xs max-[359px]:text-[10px]">
        {children}
      </DropdownMenu.Label>
    </>
  );
}
