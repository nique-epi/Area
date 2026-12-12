import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { DashboardView } from '@/features/dashboard/components/dashboard-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Dashboard');

  return { title: t('metaTitle') };
}

export default function DashboardPage() {
  return <DashboardView />;
}
