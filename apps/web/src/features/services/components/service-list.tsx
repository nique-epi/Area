'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { ServiceRow } from '@/features/services/components/service-row';
import {
  CONNECTION_ERROR_PARAM,
  connectionErrorOf,
} from '@/features/services/lib/connection-errors';
import { useServices } from '@/features/services/lib/use-services';

export function ServiceList() {
  const t = useTranslations('Services');
  const tErrors = useTranslations('Services.errors');
  const params = useSearchParams();
  const returnError = connectionErrorOf(params.get(CONNECTION_ERROR_PARAM));
  const { entries, error, retry } = useServices();

  return (
    <div className="grid gap-4">
      {returnError ? (
        <Notice tone="error">{tErrors(returnError)}</Notice>
      ) : null}
      {!entries && !error ? (
        <p role="status" className="text-muted-foreground">
          {t('loading')}
        </p>
      ) : null}
      <AuthErrorNotice error={error} />
      {error ? (
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={retry}
        >
          {t('retry')}
        </Button>
      ) : null}
      {entries?.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : null}
      {entries?.length ? (
        <ul className="grid gap-3">
          {entries.map(({ service, status }) => (
            <ServiceRow key={service.id} service={service} status={status} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
