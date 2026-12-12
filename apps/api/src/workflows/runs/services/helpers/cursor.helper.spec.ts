import {
  decodeRunCursor,
  encodeRunCursor,
} from '@/workflows/runs/services/helpers/cursor.helper.ts';

const cursor = {
  startedAt: new Date('2026-12-12T10:20:30.456Z'),
  id: '0193b1f0-7c2a-7d3e-8f10-1a2b3c4d5e6f',
};

const tokenOf = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

describe('run cursor', () => {
  it('reads back the cursor it wrote', () => {
    expect(decodeRunCursor(encodeRunCursor(cursor))).toEqual(cursor);
  });

  it.each([
    ['an empty token', ''],
    ['text that is not base64url JSON', 'not-a-cursor'],
    ['an array of numbers', tokenOf([1, 2])],
    ['an object', tokenOf({})],
    ['three items', tokenOf([cursor.startedAt.toISOString(), cursor.id, 'x'])],
    [
      'an id that is not a UUID',
      tokenOf([cursor.startedAt.toISOString(), '42']),
    ],
    ['a date that is not ISO', tokenOf(['yesterday', cursor.id])],
    ['the year 0000', tokenOf(['0000-01-01T00:00:00.000Z', cursor.id])],
    [
      'the last instant before 1970',
      tokenOf(['1969-12-31T23:59:59.999Z', cursor.id]),
    ],
  ])('refuses %s', (_case, token) => {
    expect(decodeRunCursor(token)).toBeNull();
  });

  it('accepts the first instant of 1970', () => {
    const epoch = { startedAt: new Date(0), id: cursor.id };

    expect(decodeRunCursor(encodeRunCursor(epoch))).toEqual(epoch);
  });
});
