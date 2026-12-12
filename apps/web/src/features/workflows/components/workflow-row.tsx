'use client';

import { useTranslations } from 'next-intl';
import { ActionsMenu, ActionsMenuItem } from '@/components/actions-menu';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { WorkflowDates } from '@/features/workflows/components/workflow-dates';
import { useWorkflowActivation } from '@/features/workflows/lib/use-workflow-activation';
import type { WorkflowDto } from '@/lib/api-client';

export function WorkflowRow({ workflow: initial }: { workflow: WorkflowDto }) {
  const t = useTranslations('Workflows');
  const { workflow, error, isPending, toggle } = useWorkflowActivation(initial);

  return (
    <li className="grid gap-3 rounded-lg border border-border bg-background px-4 py-4 md:px-6">
      <div className="flex items-center justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <h3 className="break-words font-semibold">{workflow.name}</h3>
          <WorkflowDates
            createdAt={workflow.createdAt}
            updatedAt={workflow.updatedAt}
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            aria-live="polite"
            className="flex items-center gap-2 rounded-control border border-border px-2.5 py-1 font-medium text-sm"
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${workflow.enabled ? 'bg-success' : 'bg-input'}`}
            />
            {workflow.enabled ? t('enabled') : t('disabled')}
          </span>
          <ActionsMenu
            label={t('actions', { name: workflow.name })}
            isPending={isPending}
          >
            <ActionsMenuItem onSelect={toggle} isDisabled={isPending}>
              {workflow.enabled ? t('disable') : t('enable')}
            </ActionsMenuItem>
          </ActionsMenu>
        </div>
      </div>
      <AuthErrorNotice error={error} />
    </li>
  );
}
