'use client';

import { useDroppable } from '@dnd-kit/react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { Button } from '@/components/button';
import { REACTION_TYPE } from '@/features/editor/components/reaction-card';
import type { Branch } from '@/features/editor/lib/draft';

const BELOW_CARDS_PRIORITY = 1;

export function addButtonId(branch: Branch) {
  return `add-${branch}`;
}

export function ReactionList({
  branch,
  title,
  isEmpty,
  onAdd,
  children,
}: {
  branch: Branch;
  title: string;
  isEmpty: boolean;
  onAdd: () => void;
  children: ReactNode;
}) {
  const t = useTranslations('Editor');
  const titleId = useId();
  const { ref, isDropTarget } = useDroppable({
    id: branch,
    accept: REACTION_TYPE,
    collisionPriority: BELOW_CARDS_PRIORITY,
  });

  return (
    <section
      ref={ref}
      aria-labelledby={titleId}
      className={`grid content-start gap-3 rounded-lg ${isDropTarget ? 'outline-2 outline-primary outline-offset-4' : ''}`}
    >
      <h2 id={titleId} className="font-semibold text-lg">
        {title}
      </h2>
      {isEmpty ? (
        <p className="text-muted-foreground text-sm">{t('emptyBranch')}</p>
      ) : (
        <ol className="grid gap-3">{children}</ol>
      )}
      <Button
        id={addButtonId(branch)}
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={onAdd}
      >
        {t('addReaction')}
      </Button>
    </section>
  );
}
