'use client';

import { useTranslations } from 'next-intl';
import {
  ActionsMenu,
  ActionsMenuDetails,
  ActionsMenuItem,
} from '@/components/actions-menu';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { WorkflowDates } from '@/features/workflows/components/workflow-dates';
import { useWorkflowActivation } from '@/features/workflows/lib/use-workflow-activation';
import { Link } from '@/i18n/navigation';
import type { WorkflowDto } from '@/lib/api-client';
import { EDIT_WORKFLOW_PATH, WORKFLOW_ID_PARAM } from '@/lib/routes';

export function WorkflowRow({ workflow: initial }: { workflow: WorkflowDto }) {
  const t = useTranslations('Workflows');
  const { workflow, error, isPending, toggle } = useWorkflowActivation(initial);
  const state = workflow.enabled ? t('enabled') : t('disabled');

  return (
    <li className="grid gap-3 rounded-lg border border-border bg-background px-4 py-4 md:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <h3 className="break-words font-semibold">
          <Link
            href={{
              pathname: EDIT_WORKFLOW_PATH,
              query: { [WORKFLOW_ID_PARAM]: workflow.id },
            }}
            className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
          >
            {workflow.name}
          </Link>
        </h3>
        <div className="col-start-1 row-start-2 hidden text-sm sm:block">
          <WorkflowDates
            createdAt={workflow.createdAt}
            updatedAt={workflow.updatedAt}
            month="long"
          />
        </div>
        <span
          aria-live="polite"
          title={state}
          className="relative col-start-1 row-start-2 flex items-center gap-2 text-sm sm:col-start-2 sm:row-span-2 sm:row-start-1"
        >
          <span
            aria-hidden="true"
            className={`size-2.5 rounded-full ${workflow.enabled ? 'bg-active' : 'bg-input'}`}
          />
          <span className="sm:sr-only">{state}</span>
        </span>
        <div className="col-start-2 row-span-2 row-start-1 sm:col-start-3">
          <ActionsMenu
            label={t('actions', { name: workflow.name })}
            isPending={isPending}
          >
            <ActionsMenuItem onSelect={toggle} isDisabled={isPending}>
              {workflow.enabled ? t('disable') : t('enable')}
            </ActionsMenuItem>
            <div className="sm:hidden">
              <ActionsMenuDetails>
                <WorkflowDates
                  createdAt={workflow.createdAt}
                  updatedAt={workflow.updatedAt}
                  month="short"
                />
              </ActionsMenuDetails>
            </div>
          </ActionsMenu>
        </div>
      </div>
      <AuthErrorNotice error={error} />
    </li>
  );
}
