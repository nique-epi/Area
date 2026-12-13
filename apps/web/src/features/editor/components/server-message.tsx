import { useTranslations } from 'next-intl';
import { Notice } from '@/components/notice';
import type { PlacedProblem } from '@/features/editor/lib/problems';

export function ServerMessage({ message }: { message: string }) {
  const t = useTranslations('Editor');

  return (
    <>
      {t('refusedByServer')} <span lang="en">{message}</span>
    </>
  );
}

export function ServerNotices({ problems }: { problems: PlacedProblem[] }) {
  return problems.map(({ field, message }) => (
    <Notice key={`${field} ${message}`} tone="error">
      <ServerMessage message={message} />
    </Notice>
  ));
}
