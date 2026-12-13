import {
  AppRouterContext,
  type AppRouterInstance,
} from 'next/dist/shared/lib/app-router-context.shared-runtime';
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { Locale } from 'next-intl';
import type { ReactNode } from 'react';
import { renderInLocale } from '@/test/support';

export function renderAtPath(ui: ReactNode, path: string, locale?: Locale) {
  const [pathname, query] = path.split('?');
  const visits: string[] = [];
  const visit = (href: string) => {
    visits.push(href);
  };
  const router: AppRouterInstance = {
    push: visit,
    replace: visit,
    prefetch: () => {},
    refresh: () => {},
    back: () => {},
    forward: () => {},
    bfcacheId: '0',
  };
  const view = renderInLocale(
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams(query)}>
          {ui}
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
    locale,
  );
  return { ...view, visits };
}
