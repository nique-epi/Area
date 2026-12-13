import type { Reply } from '@/test/api-server';

export const SESSION: Reply = {
  status: 200,
  body: {
    session: { id: 's1', userId: 'u1' },
    user: { id: 'u1', name: 'Léa Martin', email: 'lea@example.test' },
  },
};
