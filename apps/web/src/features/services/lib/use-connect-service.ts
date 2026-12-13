import { useLocale } from 'next-intl';
import { useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { getPathname, useRouter } from '@/i18n/navigation';
import { linkSocialAccount, type OAuthProviderId } from '@/lib/api-client';
import { SERVICES_PATH } from '@/lib/routes';

export function useConnectService(
  serviceId: string,
  provider: OAuthProviderId,
) {
  const call = useSignedInCall();
  const router = useRouter();
  const locale = useLocale();
  const [error, setError] = useState<AuthError | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function connect() {
    setError(null);
    setIsPending(true);
    const returnUrl = `${window.location.origin}${getPathname({ href: SERVICES_PATH, locale })}`;
    const outcome = await call((options) =>
      linkSocialAccount(
        {
          provider,
          callbackURL: returnUrl,
          errorCallbackURL: returnUrl,
          disableRedirect: true,
          additionalData: { serviceId },
        },
        options,
      ),
    );
    if ('data' in outcome && outcome.data.url) {
      router.push(outcome.data.url);
      return;
    }
    if ('data' in outcome) setError('UNKNOWN');
    if ('error' in outcome) setError(outcome.error);
    setIsPending(false);
  }

  return { error, isPending, connect };
}
