'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { WorkflowRow } from '@/features/workflows/components/workflow-row';
import { useWorkflows } from '@/features/workflows/lib/use-workflows';

export function WorkflowList() {
  const t = useTranslations('Workflows');
  const titleId = useId();
  const { workflows, error } = useWorkflows();

  return (
    <section aria-labelledby={titleId} className="mt-4 grid gap-4">
      <h2 id={titleId} className="font-semibold text-xl">
        {t('title')}
      </h2>
      {!workflows && !error ? (
        <p role="status" className="text-muted-foreground">
          {t('loading')}
        </p>
      ) : null}
      <AuthErrorNotice error={error} />
      {workflows?.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : null}
      {workflows?.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border bg-background">
          {workflows.map((workflow) => (
            <WorkflowRow key={workflow.id} workflow={workflow} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
