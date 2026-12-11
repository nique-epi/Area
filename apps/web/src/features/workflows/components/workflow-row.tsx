'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Switch } from '@/components/switch';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { useWorkflowActivation } from '@/features/workflows/lib/use-workflow-activation';
import type { WorkflowDto } from '@/lib/api-client';

export function WorkflowRow({ workflow }: { workflow: WorkflowDto }) {
  const t = useTranslations('Workflows');
  const nameId = useId();
  const { isEnabled, error, isPending, toggle } =
    useWorkflowActivation(workflow);

  return (
    <li className="grid gap-3 px-4 py-4 md:px-6">
      <div className="flex items-center justify-between gap-4">
        <span id={nameId} className="min-w-0 break-words font-semibold">
          {workflow.name}
        </span>
        <div className="flex shrink-0 items-center gap-3">
          <span aria-hidden="true" className="text-muted-foreground text-sm">
            {isEnabled ? t('enabled') : t('disabled')}
          </span>
          <Switch
            labelledBy={nameId}
            isOn={isEnabled}
            isPending={isPending}
            onToggle={toggle}
          />
        </div>
      </div>
      <AuthErrorNotice error={error} />
    </li>
  );
}
