import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useAuthRequest } from '@/features/auth/lib/use-auth-request';

type Request = Parameters<ReturnType<typeof useAuthRequest>['run']>[0];

function Caller({ request }: { request: Request }) {
  const { isPending, run } = useAuthRequest();

  return (
    <button type="button" aria-busy={isPending} onClick={() => run(request)}>
      Run
    </button>
  );
}

test('lets the browser keep and send the session cookie of the API', async () => {
  const received: RequestInit[] = [];
  const request: Request = async (options) => {
    received.push(options);
    return { status: 200, data: null };
  };
  render(<Caller request={request} />);
  const button = screen.getByRole('button', { name: 'Run' });

  fireEvent.click(button);

  expect(received).toEqual([{ credentials: 'include' }]);
  await waitFor(() => expect(button.getAttribute('aria-busy')).toBe('false'));
});
