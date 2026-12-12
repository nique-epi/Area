import type { ReactNode } from 'react';

const TONE_STYLES = {
  error: 'border-destructive text-destructive',
  warning: 'border-warning bg-warning text-foreground',
  success: 'border-success-subtle bg-success-subtle text-success',
} as const;

type NoticeTone = keyof typeof TONE_STYLES;

export function Notice({
  tone,
  children,
}: {
  tone: NoticeTone;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === 'success' ? 'status' : 'alert'}
      className={`rounded-control border px-3 py-2.5 font-medium text-sm ${TONE_STYLES[tone]}`}
    >
      {children}
    </div>
  );
}
