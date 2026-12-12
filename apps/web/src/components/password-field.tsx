'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { TextField, type TextFieldProps } from '@/components/text-field';

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'trailing'>;

export function PasswordField(props: PasswordFieldProps) {
  const t = useTranslations('Auth');
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          aria-pressed={isVisible}
          aria-label={t('showPasswordLabel')}
          onClick={() => setIsVisible((visible) => !visible)}
          className="h-9 rounded-control px-3 font-semibold text-muted-foreground text-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          {t('showPassword')}
        </button>
      }
    />
  );
}
