import { requestProblems } from '@/app.validation.ts';

describe('requestProblems', () => {
  it('joins the keys of a path with dots', () => {
    expect(
      requestProblems([
        { message: 'Too small', path: ['definition', 'nodes', 0, 'id'] },
      ]),
    ).toEqual([{ path: 'definition.nodes.0.id', message: 'Too small' }]);
  });

  it('reads the key of a path segment given as an object', () => {
    expect(
      requestProblems([{ message: 'Required', path: [{ key: 'name' }] }]),
    ).toEqual([{ path: 'name', message: 'Required' }]);
  });

  it('gives an empty path to an issue about the whole body', () => {
    expect(requestProblems([{ message: 'Expected object' }])).toEqual([
      { path: '', message: 'Expected object' },
    ]);
  });
});
