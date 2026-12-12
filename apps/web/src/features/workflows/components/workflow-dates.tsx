'use client';

import { useFormatter, useNow, useTranslations } from 'next-intl';
import type { WorkflowDto } from '@/lib/api-client';

const REFRESH_INTERVAL_MS = 10_000;

export function WorkflowDates({
  createdAt,
  updatedAt,
}: Pick<WorkflowDto, 'createdAt' | 'updatedAt'>) {
  const t = useTranslations('Workflows');
  const format = useFormatter();
  const now = useNow({ updateInterval: REFRESH_INTERVAL_MS });
  const updated = new Date(updatedAt);

  return (
    <p className="flex flex-col gap-x-3 text-muted-foreground text-sm sm:flex-row sm:flex-wrap">
      <span>
        {t('updated', {
          when: format.relativeTime(updated, updated > now ? updated : now),
        })}
      </span>
      <span aria-hidden="true" className="hidden sm:inline">
        |
      </span>
      <span>
        {t('created', {
          date: format.dateTime(new Date(createdAt), {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        })}
      </span>
    </p>
  );
}
