import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { routing } from '@/i18n/routing';

export const metadata: Metadata = {
  title: 'AREA',
};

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
