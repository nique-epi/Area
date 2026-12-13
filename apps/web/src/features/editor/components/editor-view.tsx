'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { Notice } from '@/components/notice';
import { TextLink } from '@/components/text-link';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { SignedInShell } from '@/features/auth/components/signed-in-shell';
import { WorkflowForm } from '@/features/editor/components/workflow-form';
import { draftFrom, newDraft } from '@/features/editor/lib/draft';
import { useEditorData } from '@/features/editor/lib/use-editor-data';
import { DASHBOARD_PATH, WORKFLOW_ID_PARAM } from '@/lib/routes';

function Unavailable({ reason }: { reason: 'missing' | 'unreadable' }) {
  const t = useTranslations('Editor');

  return (
    <>
      <Notice tone="error">{t(reason)}</Notice>
      <TextLink href={DASHBOARD_PATH}>{t('back')}</TextLink>
    </>
  );
}

function Editor({ workflowId }: { workflowId: string | null }) {
  const t = useTranslations('Editor');
  const data = useEditorData(workflowId);

  if (data.state === 'loading') {
    return (
      <p role="status" className="text-muted-foreground">
        {t('loading')}
      </p>
    );
  }
  if (data.state === 'failed') return <AuthErrorNotice error={data.error} />;
  if (data.state === 'missing') return <Unavailable reason="missing" />;

  const { services, workflow } = data;
  const draft = workflow ? draftFrom(workflow.definition) : newDraft();
  if (!draft) return <Unavailable reason="unreadable" />;

  return (
    <>
      {services.length === 0 ? (
        <Notice tone="warning">{t('noService')}</Notice>
      ) : null}
      <WorkflowForm
        workflowId={workflowId}
        initialName={workflow?.name ?? ''}
        initialDraft={draft}
        services={services}
      />
    </>
  );
}

export function NewWorkflowView() {
  const t = useTranslations('Editor');

  return (
    <SignedInShell>
      {() => (
        <>
          <AuthHeading title={t('newTitle')} />
          <Editor workflowId={null} />
        </>
      )}
    </SignedInShell>
  );
}

function SavedWorkflowEditor() {
  const workflowId = useSearchParams().get(WORKFLOW_ID_PARAM);

  return workflowId ? (
    <Editor key={workflowId} workflowId={workflowId} />
  ) : (
    <Unavailable reason="missing" />
  );
}

export function EditWorkflowView() {
  const t = useTranslations('Editor');

  return (
    <SignedInShell>
      {() => (
        <>
          <AuthHeading title={t('editTitle')} />
          <Suspense>
            <SavedWorkflowEditor />
          </Suspense>
        </>
      )}
    </SignedInShell>
  );
}
