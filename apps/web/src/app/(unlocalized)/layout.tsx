import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { routing } from '@/i18n/routing';

export const metadata: Metadata = {
  title: 'AREA',
};

// Root layout of the pages outside `[locale]`, which only send the reader to a localized page.
export default function UnlocalizedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang={routing.defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
