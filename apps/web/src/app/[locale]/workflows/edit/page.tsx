import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { EditWorkflowView } from '@/features/editor/components/editor-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Editor');

  return { title: t('editMetaTitle') };
}

export default function EditWorkflowPage() {
  return <EditWorkflowView />;
}
