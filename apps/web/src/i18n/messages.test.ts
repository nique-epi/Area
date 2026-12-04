import { expect, test } from 'vitest';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

function keysOf(messages: object, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keysOf(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

function valuesOf(messages: object): string[] {
  return Object.values(messages).flatMap((value) =>
    typeof value === 'object' && value !== null
      ? valuesOf(value)
      : [String(value)],
  );
}

test('every language defines the same message keys', () => {
  expect(keysOf(fr).sort()).toEqual(keysOf(en).sort());
});

test.each([
  ['en', en],
  ['fr', fr],
])(
  'every %s message is non-empty and starts with a capital letter',
  (_locale, messages) => {
    for (const value of valuesOf(messages)) {
      expect(value.trim()).not.toBe('');
      expect(value[0]).toBe(value[0].toLocaleUpperCase());
    }
  },
);
