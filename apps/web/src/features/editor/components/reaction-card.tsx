'use client';

import { useSortable } from '@dnd-kit/react/sortable';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/icon-button';
import type { Branch, Step } from '@/features/editor/lib/draft';

export const REACTION_TYPE = 'reaction';

export type MoveDirection = 'up' | 'down';

export function moveButtonId(stepId: string, direction: MoveDirection) {
  return `${stepId}-${direction}`;
}

export function reactionTitleId(stepId: string) {
  return `${stepId}-title`;
}

type ReactionCardProps = {
  step: Step;
  branch: Branch;
  index: number;
  number: number;
  canMove: Record<MoveDirection, boolean>;
  onMove: (direction: MoveDirection) => void;
  onRemove: () => void;
  children: ReactNode;
};

export function ReactionCard({
  step,
  branch,
  index,
  number,
  canMove,
  onMove,
  onRemove,
  children,
}: ReactionCardProps) {
  const t = useTranslations('Editor');
  const titleId = reactionTitleId(step.id);
  const { ref, handleRef, isDragging } = useSortable({
    id: step.id,
    index,
    group: branch,
    type: REACTION_TYPE,
    accept: REACTION_TYPE,
  });

  return (
    <li
      ref={ref}
      aria-labelledby={titleId}
      className={`grid gap-4 rounded-lg border border-border bg-background p-4 ${isDragging ? 'shadow-lg' : ''}`}
    >
      <div className="flex items-center gap-1">
        <span
          ref={handleRef}
          className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 fill-current"
          >
            <path d="M6 4h2v2H6zM12 4h2v2h-2zM6 9h2v2H6zM12 9h2v2h-2zM6 14h2v2H6zM12 14h2v2h-2z" />
          </svg>
        </span>
        <h3
          id={titleId}
          tabIndex={-1}
          className="flex-1 font-semibold outline-none"
        >
          {t('reaction', { number })}
        </h3>
        {(['up', 'down'] as const).map((direction) => (
          <IconButton
            key={direction}
            id={moveButtonId(step.id, direction)}
            icon={direction}
            label={t(`move.${direction}`, { number })}
            isDisabled={!canMove[direction]}
            onClick={() => onMove(direction)}
          />
        ))}
        <IconButton
          icon="remove"
          label={t('remove', { number })}
          onClick={onRemove}
        />
      </div>
      {children}
    </li>
  );
}
