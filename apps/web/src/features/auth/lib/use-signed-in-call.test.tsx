import { fireEvent, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { renderAtPath } from '@/test/routed';

type Request = Parameters<ReturnType<typeof useSignedInCall>>[0];

function Caller({ request }: { request: Request }) {
  const call = useSignedInCall();

  return (
    <button type="button" onClick={() => call(request)}>
      Call
    </button>
  );
}

test('lets the browser send the session cookie to the API', () => {
  const received: RequestInit[] = [];
  const request: Request = async (options) => {
    received.push(options);
    return { status: 200, data: null };
  };
  renderAtPath(<Caller request={request} />, '/fr/dashboard');

  fireEvent.click(screen.getByRole('button', { name: 'Call' }));

  expect(received).toEqual([{ credentials: 'include' }]);
});
