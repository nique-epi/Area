import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import GlobalNotFound, { metadata } from '@/app/global-not-found';

function renderDocument() {
  return new DOMParser().parseFromString(
    renderToStaticMarkup(<GlobalNotFound />),
    'text/html',
  );
}

test('states the error in the default language as the main heading', () => {
  const page = renderDocument();

  expect(page.documentElement.lang).toBe('en');
  expect(page.querySelector('h1')?.textContent).toBe('Page not found');
  expect(metadata.title).toBe('Page not found · AREA');
});

test('states the error in french too, tagged with its language', () => {
  const page = renderDocument();

  expect(page.querySelector('p[lang="fr"]')?.textContent).toBe(
    'Page introuvable',
  );
});

test('links to the home page of each language', () => {
  const page = renderDocument();
  const links = [...page.querySelectorAll('a')].map((link) => [
    link.textContent,
    link.getAttribute('href'),
  ]);

  expect(links).toEqual([
    ['English', '/en'],
    ['Français', '/fr'],
  ]);
});
