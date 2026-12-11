'use client';

import { useTranslations } from 'next-intl';
import { Notice } from '@/components/notice';
import {
  type AuthError,
  type AuthField,
  fieldOf,
} from '@/features/auth/lib/auth-errors';

const WARNING_ERRORS: readonly AuthError[] = [
  'EMAIL_NOT_VERIFIED',
  'EMAIL_ALREADY_VERIFIED',
];

export function AuthErrorNotice({ error }: { error: AuthError | null }) {
  const t = useTranslations('Auth.errors');
  if (!error || fieldOf(error)) return null;

  return (
    <Notice tone={WARNING_ERRORS.includes(error) ? 'warning' : 'error'}>
      {t(error)}
    </Notice>
  );
}

export function useFieldError(error: AuthError | null) {
  const t = useTranslations('Auth.errors');

  return (field: AuthField) =>
    error && fieldOf(error) === field ? t(error) : undefined;
}
