'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Button, buttonStyles } from '@/components/button';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { WorkflowRow } from '@/features/workflows/components/workflow-row';
import { useWorkflows } from '@/features/workflows/lib/use-workflows';
import { Link } from '@/i18n/navigation';
import { NEW_WORKFLOW_PATH } from '@/lib/routes';

export function WorkflowList() {
  const t = useTranslations('Workflows');
  const titleId = useId();
  const { workflows, error, retry } = useWorkflows();

  return (
    <section aria-labelledby={titleId} className="mt-4 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id={titleId} className="font-semibold text-xl">
          {t('title')}
        </h2>
        <Link href={NEW_WORKFLOW_PATH} className={buttonStyles('primary')}>
          {t('new')}
        </Link>
      </div>
      {!workflows && !error ? (
        <p role="status" className="text-muted-foreground">
          {t('loading')}
        </p>
      ) : null}
      <AuthErrorNotice error={error} />
      {error ? (
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={retry}
        >
          {t('retry')}
        </Button>
      ) : null}
      {workflows?.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : null}
      {workflows?.length ? (
        <ul className="grid gap-3">
          {workflows.map((workflow) => (
            <WorkflowRow key={workflow.id} workflow={workflow} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
