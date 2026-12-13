import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { NewWorkflowView } from '@/features/editor/components/editor-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Editor');

  return { title: t('newMetaTitle') };
}

export default function NewWorkflowPage() {
  return <NewWorkflowView />;
}
