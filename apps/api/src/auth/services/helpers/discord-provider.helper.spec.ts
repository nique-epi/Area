import { guildIdsOf } from '@/auth/services/helpers/discord-provider.helper.ts';

describe('guildIdsOf', () => {
  it('gives the server a bot authorization added the bot to', () => {
    expect(
      guildIdsOf({
        access_token: 'token',
        guild: { id: '290926798626357999', name: 'Test server' },
      }),
    ).toEqual(['290926798626357999']);
  });

  it.each([
    ['no token response', undefined],
    ['a token response without a server', { access_token: 'token' }],
    ['a server that is not an object', { guild: '290926798626357999' }],
    ['a server without an id', { guild: { name: 'Test server' } }],
    ['a server whose id is not text', { guild: { id: 290926798 } }],
    ['a null server', { guild: null }],
  ])('gives nothing for %s', (_label, response) => {
    expect(guildIdsOf(response)).toEqual([]);
  });
});
