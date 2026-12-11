import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandMark } from '@/components/brand-mark';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { PlaneArt, type PlaneTone } from '@/features/auth/components/plane-art';

const PLANE_STYLES = {
  blue: 'bg-primary text-primary-foreground',
  lime: 'bg-success-subtle text-success',
  graphite: 'bg-graphite text-coconut',
} as const satisfies Record<PlaneTone, string>;

export function AuthShell({
  tone,
  headline,
  children,
}: {
  tone: PlaneTone;
  headline: string;
  children: ReactNode;
}) {
  const t = useTranslations('Metadata');

  return (
    <div className="grid min-h-dvh md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside
        className={`flex flex-col justify-between gap-6 p-6 md:p-10 ${PLANE_STYLES[tone]}`}
      >
        <span className="flex items-center gap-2 font-semibold">
          <BrandMark />
          {t('title')}
        </span>
        <PlaneArt tone={tone} />
        <p className="text-balance font-bold font-display font-stretch-semi-expanded text-3xl leading-none tracking-tight md:text-5xl">
          {headline}
        </p>
      </aside>
      <main className="flex flex-col gap-8 px-6 py-8 md:px-12">
        <div className="flex justify-end">
          <LocaleSwitcher />
        </div>
        <div className="mx-auto my-auto w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
