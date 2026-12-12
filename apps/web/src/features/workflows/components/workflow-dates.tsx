'use client';

import { useFormatter, useNow, useTranslations } from 'next-intl';
import type { WorkflowDto } from '@/lib/api-client';

const REFRESH_INTERVAL_MS = 10_000;

type WorkflowDatesProps = Pick<WorkflowDto, 'createdAt' | 'updatedAt'> & {
  month: 'long' | 'short';
};

export function WorkflowDates({
  createdAt,
  updatedAt,
  month,
}: WorkflowDatesProps) {
  const t = useTranslations('Workflows');
  const format = useFormatter();
  const now = useNow({ updateInterval: REFRESH_INTERVAL_MS });
  const updated = new Date(updatedAt);

  return (
    <p className="flex gap-x-[0.75em] whitespace-nowrap text-muted-foreground">
      <span>
        {t('updated', {
          when: format.relativeTime(updated, updated > now ? updated : now),
        })}
      </span>
      <span aria-hidden="true">|</span>
      <span>
        {t('created', {
          date: format.dateTime(new Date(createdAt), {
            day: 'numeric',
            month,
            year: 'numeric',
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        })}
      </span>
    </p>
  );
}
