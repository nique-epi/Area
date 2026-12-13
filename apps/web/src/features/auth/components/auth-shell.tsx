import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandMark } from '@/components/brand-mark';
import { LocaleSwitcher } from '@/components/locale-switcher';

export function AuthShell({ children }: { children: ReactNode }) {
  const t = useTranslations('Metadata');

  return (
    <div className="flex min-h-dvh flex-col bg-coconut">
      <header className="flex items-center justify-between gap-4 px-6 py-5 md:px-10">
        <span className="flex items-center gap-2 font-semibold">
          <BrandMark className="bg-primary" />
          {t('title')}
        </span>
        <LocaleSwitcher />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 md:items-center md:pt-0">
        <div className="w-full max-w-sm overflow-hidden rounded-lg border border-border bg-background p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
