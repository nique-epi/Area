'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/button';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { useConnectService } from '@/features/services/lib/use-connect-service';
import type {
  CatalogServiceDto,
  OAuthProviderId,
  ServiceConnectionStatus,
} from '@/lib/api-client';

const STATE_KEYS = {
  CONNECTED: 'connected',
  NEEDS_RECONNECT: 'needsReconnect',
} as const satisfies Record<ServiceConnectionStatus, string>;

function RowFrame({
  service,
  children,
  notice,
}: {
  service: CatalogServiceDto;
  children: ReactNode;
  notice?: ReactNode;
}) {
  return (
    <li className="grid gap-3 rounded-lg border border-border bg-background px-4 py-4 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="grid gap-1">
          <h3 className="font-semibold">{service.name}</h3>
          <p className="text-muted-foreground text-sm">{service.description}</p>
        </div>
        {children}
      </div>
      {notice}
    </li>
  );
}

function ConnectableRow({
  service,
  provider,
  status,
}: {
  service: CatalogServiceDto;
  provider: OAuthProviderId;
  status: ServiceConnectionStatus | null;
}) {
  const t = useTranslations('Services');
  const { error, isPending, connect } = useConnectService(service.id, provider);

  return (
    <RowFrame service={service} notice={<AuthErrorNotice error={error} />}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm">
          {status ? t(STATE_KEYS[status]) : t('notConnected')}
        </span>
        {status === 'CONNECTED' ? null : (
          <Button
            onClick={connect}
            isPending={isPending}
            aria-label={t(status ? 'reconnectService' : 'connectService', {
              name: service.name,
            })}
          >
            {status ? t('reconnect') : t('connect')}
          </Button>
        )}
      </div>
    </RowFrame>
  );
}

export function ServiceRow({
  service,
  status,
}: {
  service: CatalogServiceDto;
  status: ServiceConnectionStatus | null;
}) {
  const t = useTranslations('Services');

  if (!service.oauthProvider) {
    return (
      <RowFrame service={service}>
        <span className="text-sm">{t('noConnection')}</span>
      </RowFrame>
    );
  }
  return (
    <ConnectableRow
      service={service}
      provider={service.oauthProvider}
      status={status}
    />
  );
}
